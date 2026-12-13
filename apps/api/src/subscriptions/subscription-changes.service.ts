import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  type DeliveryAddress,
  FREQUENCY_LABEL,
  GRIND_LABEL,
  type Grind,
  type SubscriptionAction,
  type SubscriptionFrequency,
  type SubscriptionView,
  money,
} from '@boldstone/shared';
import type { Prisma } from '../generated/prisma/client.js';
import type { Grind as DbGrind, SubscriptionFrequency as DbFrequency } from '../generated/prisma/enums.js';
import type { Actor } from '../common/actor.js';
import { addDaysIso, dbDateToIso, isoToDbDate, todayLocal } from '../common/dates.js';
import { fromDb, toDb } from '../common/enum-map.js';
import { AuditService } from '../audit/audit.service.js';
import { addressOf } from '../orders/order-views.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payments/payment-provider.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { advanceChargeDate } from './schedule.js';
import { SubscriptionsService } from './subscriptions.service.js';

export const SUBSCRIPTION_INCLUDE = {
  customer: true,
  variant: { include: { product: true } },
  cycles: { orderBy: { chargeOn: 'desc' }, include: { order: true } },
} satisfies Prisma.SubscriptionInclude;

type SubscriptionRow = Prisma.SubscriptionGetPayload<{ include: typeof SUBSCRIPTION_INCLUDE }>;

/** The latest cycle failed and nothing has been charged since. */
export function attentionOf(sub: SubscriptionRow): { needsAttention: boolean; reason?: string } {
  if (sub.status !== 'ACTIVE') return { needsAttention: false };
  const lastDone = sub.cycles.find((c) => c.status === 'CHARGED' || c.status === 'FAILED');
  if (lastDone?.status !== 'FAILED') return { needsAttention: false };
  return { needsAttention: true, reason: lastDone.note ?? 'The last payment failed' };
}

export function toSubscriptionView(sub: SubscriptionRow): SubscriptionView {
  const attention = attentionOf(sub);
  const address = addressOf(sub);
  return {
    id: sub.id,
    status: sub.status,
    needsAttention: attention.needsAttention,
    ...(attention.reason ? { attentionReason: attention.reason } : {}),
    productName: sub.variant.product.name,
    productSlug: sub.variant.product.slug,
    sku: sub.variant.sku,
    weightGrams: sub.variant.weightGrams,
    grind: fromDb<Grind>(sub.grind),
    quantity: sub.quantity,
    frequency: fromDb<SubscriptionFrequency>(sub.frequency),
    nextChargeOn: dbDateToIso(sub.nextChargeOn),
    price: money(Math.round(sub.variant.priceAmount * sub.quantity * (1 - sub.discountPct / 100)), sub.variant.currency),
    discountPct: sub.discountPct,
    hasSavedCard: Boolean(sub.savedPaymentMethodId),
    ...(address ? { address } : {}),
    customer: { id: sub.customer.id, fullName: sub.customer.fullName, email: sub.customer.email },
    createdAt: sub.createdAt.toISOString(),
    history: sub.cycles.map((c) => ({
      chargeOn: dbDateToIso(c.chargeOn),
      status: c.status,
      ...(c.order ? { orderNumber: c.order.number } : {}),
      ...(c.note ? { note: c.note } : {}),
    })),
  };
}

/**
 * Changes to a subscription, the same for customers (their account) and staff (admin):
 * skip, change date, pause, resume, cancel, change coffee/size/grind/quantity, change address,
 * and saving a new card (which retries a failed renewal straight away).
 */
@Injectable()
export class SubscriptionChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly subscriptions: SubscriptionsService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async get(id: string, customerId?: string): Promise<SubscriptionRow> {
    const sub = await this.prisma.subscription.findUnique({ where: { id }, include: SUBSCRIPTION_INCLUDE });
    if (!sub || (customerId && sub.customerId !== customerId)) throw new NotFoundException('No such subscription.');
    return sub;
  }

  async apply(id: string, change: SubscriptionAction, actor: Actor, opts: { customerId?: string; now?: Date } = {}): Promise<SubscriptionView> {
    const sub = await this.get(id, opts.customerId);
    const today = todayLocal(opts.now ?? new Date());
    if (sub.status === 'CANCELLED') throw new BadRequestException('This subscription has been cancelled. Start a new one from the shop.');
    const current = dbDateToIso(sub.nextChargeOn);
    let data: Prisma.SubscriptionUpdateInput = {};
    let summary: string;

    switch (change.action) {
      case 'pause':
        data = { status: 'PAUSED' };
        summary = 'Your subscription is paused. Nothing will be charged until you resume it.';
        break;
      case 'resume': {
        const next = change.nextChargeOn ?? (current > today ? current : addDaysIso(today, 1));
        assertFutureDate(next, today);
        data = { status: 'ACTIVE', nextChargeOn: isoToDbDate(next) };
        summary = `Your subscription is back on. Next charge: ${next}.`;
        break;
      }
      case 'cancel':
        data = { status: 'CANCELLED' };
        summary = 'Your subscription is cancelled. Nothing more will be charged.';
        break;
      case 'skip': {
        const next = advanceChargeDate(current, fromDb<SubscriptionFrequency>(sub.frequency));
        await this.prisma.subscriptionCycle.upsert({
          where: { subscriptionId_chargeOn: { subscriptionId: id, chargeOn: sub.nextChargeOn } },
          create: { subscriptionId: id, chargeOn: sub.nextChargeOn, status: 'SKIPPED', note: 'Skipped' },
          update: { status: 'SKIPPED', note: 'Skipped' },
        });
        data = { nextChargeOn: isoToDbDate(next) };
        summary = `The ${current} delivery is skipped. Next charge: ${next}.`;
        break;
      }
      case 'change-date':
        assertFutureDate(change.nextChargeOn, today);
        if (change.nextChargeOn > addDaysIso(today, 120)) throw new BadRequestException('Pick a date within the next four months.');
        data = { nextChargeOn: isoToDbDate(change.nextChargeOn) };
        summary = `Next charge moved to ${change.nextChargeOn}.`;
        break;
      case 'change-item': {
        const parts: string[] = [];
        if (change.sku && change.sku !== sub.variant.sku) {
          const variant = await this.prisma.productVariant.findFirst({
            where: { sku: change.sku, isActive: true, product: { isActive: true } },
            include: { product: true },
          });
          if (!variant) throw new BadRequestException('That coffee or size isn’t available right now.');
          data.variant = { connect: { id: variant.id } };
          data.discountPct = variant.product.subscriptionDiscountPct;
          parts.push(`${variant.product.name} ${variant.weightGrams} g`);
        }
        if (change.grind) {
          data.grind = toDb<DbGrind>(change.grind);
          parts.push(GRIND_LABEL[change.grind]);
        }
        if (change.quantity) {
          if (!Number.isInteger(change.quantity) || change.quantity < 1 || change.quantity > 10) {
            throw new BadRequestException('Choose between 1 and 10 bags.');
          }
          data.quantity = change.quantity;
          parts.push(`${change.quantity} bag${change.quantity === 1 ? '' : 's'}`);
        }
        if (change.frequency) {
          data.frequency = toDb<DbFrequency>(change.frequency);
          parts.push(FREQUENCY_LABEL[change.frequency].toLowerCase());
        }
        if (parts.length === 0) throw new BadRequestException('Nothing to change.');
        summary = `From your next delivery: ${parts.join(', ')}.`;
        break;
      }
      case 'change-address':
        data = addressData(change.address);
        summary = `Deliveries will go to ${change.address.line1}, ${change.address.suburb}.`;
        break;
    }

    await this.prisma.subscription.update({ where: { id }, data });
    await this.audit.record({ actor, action: `subscription.${change.action}`, entity: 'Subscription', entityId: id, data: { summary } });
    if (actor.id.startsWith('staff:')) {
      // Staff changed it on the customer's behalf: let them know.
      await this.notifications.send({ channel: 'email', to: sub.customer.email, template: 'subscription.changed', data: { summary } });
    }
    return toSubscriptionView(await this.get(id));
  }

  /** "Update card", step 1: the browser shows Stripe's card form with this secret. */
  async startCardUpdate(customerId: string): Promise<{ clientSecret: string }> {
    const customer = await this.prisma.customer.findUniqueOrThrow({ where: { id: customerId } });
    const setup = await this.provider.startCardSetup({
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      providerCustomerId: customer.stripeCustomerId,
    });
    if (setup.providerCustomerId !== customer.stripeCustomerId) {
      await this.prisma.customer.update({ where: { id: customerId }, data: { stripeCustomerId: setup.providerCustomerId } });
    }
    return { clientSecret: setup.clientSecret };
  }

  /**
   * "Update card", step 2: the card is saved on all the customer's live subscriptions,
   * and any renewal that failed is charged again straight away.
   */
  async finishCardUpdate(customerId: string, setupReference: string, actor: Actor): Promise<{ retried: string[] }> {
    const customer = await this.prisma.customer.findUniqueOrThrow({ where: { id: customerId } });
    if (!customer.stripeCustomerId) throw new BadRequestException('Start the card update again.');
    const token = await this.provider.finishCardSetup(setupReference, customer.stripeCustomerId);
    const subs = await this.prisma.subscription.findMany({
      where: { customerId, status: { not: 'CANCELLED' } },
      include: SUBSCRIPTION_INCLUDE,
    });
    await this.prisma.subscription.updateMany({
      where: { id: { in: subs.map((s) => s.id) } },
      data: { savedPaymentMethodId: token },
    });
    await this.audit.record({ actor, action: 'customer.card_updated', entity: 'Customer', entityId: customerId, data: { subscriptions: subs.length } });

    const retried: string[] = [];
    for (const sub of subs) {
      const failedCycle = sub.status === 'ACTIVE' && attentionOf(sub).needsAttention
        ? sub.cycles.find((c) => c.status === 'FAILED')
        : undefined;
      if (!failedCycle) continue;
      const result = await this.subscriptions.retryCycle(sub.id, dbDateToIso(failedCycle.chargeOn));
      if (result.ok) retried.push(result.orderNumber);
    }
    return { retried };
  }
}

function assertFutureDate(iso: string, today: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new BadRequestException('Pick a date.');
  if (iso <= today) throw new BadRequestException('Pick a date from tomorrow onwards.');
}

function addressData(a: DeliveryAddress): Prisma.SubscriptionUpdateInput {
  return {
    deliveryLine1: a.line1.trim(),
    deliverySuburb: a.suburb.trim(),
    deliveryState: a.state,
    deliveryPostcode: a.postcode.trim(),
    deliveryDirections: a.directions?.trim() || null,
  };
}
