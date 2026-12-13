import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  type CartLine,
  type Grind,
  type PaymentMethod,
  type SubscriptionFrequency,
  type DeliveryZoneId,
  cartLineKey,
  priceCart,
} from '@boldstone/shared';
import { Prisma } from '../generated/prisma/client.js';
import { SYSTEM_ACTORS } from '../common/actor.js';
import { dbDateToIso, isoToDbDate, todayLocal } from '../common/dates.js';
import { fromDb } from '../common/enum-map.js';
import { nextNumber } from '../common/numbering.js';
import { AuditService } from '../audit/audit.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payments/payment-provider.js';
import { PaymentsService } from '../payments/payments.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { actionFor, advanceChargeDate, lookaheadDate } from './schedule.js';

export interface DailyRunReport {
  date: string;
  reminded: string[];
  renewed: { subscriptionId: string; orderNumber: string }[];
  failed: { subscriptionId: string; reason: string }[];
}

const actor = SYSTEM_ACTORS.subscriptionsWorker;

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
    private readonly payments: PaymentsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  /** The daily job. Safe to run more than once a day. */
  async runDaily(now: Date = new Date()): Promise<DailyRunReport> {
    const today = todayLocal(now);
    const report: DailyRunReport = { date: today, reminded: [], renewed: [], failed: [] };

    const due = await this.prisma.subscription.findMany({
      where: { status: 'ACTIVE', nextChargeOn: { lte: isoToDbDate(lookaheadDate(today)) } },
      include: { customer: true, variant: { include: { product: true } }, cycles: true },
      orderBy: { nextChargeOn: 'asc' },
    });

    for (const sub of due) {
      const chargeOn = dbDateToIso(sub.nextChargeOn);
      const cycle = sub.cycles.find((c) => dbDateToIso(c.chargeOn) === chargeOn);
      const action = actionFor(
        {
          status: sub.status,
          nextChargeOn: chargeOn,
          reminded: Boolean(cycle?.remindedAt),
          processed: cycle ? ['CHARGED', 'FAILED', 'SKIPPED'].includes(cycle.status) : false,
        },
        today,
      );

      try {
        if (action === 'remind') {
          await this.remind(sub.id, chargeOn, sub.customer.email, sub.variant.product.name);
          report.reminded.push(sub.id);
        } else if (action === 'charge') {
          const result = await this.renew(sub.id, chargeOn, now);
          if (result.ok) report.renewed.push({ subscriptionId: sub.id, orderNumber: result.orderNumber });
          else report.failed.push({ subscriptionId: sub.id, reason: result.reason });
        }
      } catch (err) {
        this.logger.error(`Subscription ${sub.id}: ${(err as Error).message}`);
        report.failed.push({ subscriptionId: sub.id, reason: (err as Error).message });
      }
    }

    this.logger.log(
      `Daily run ${today}: ${report.reminded.length} reminded, ${report.renewed.length} renewed, ${report.failed.length} failed`,
    );
    return report;
  }

  private async remind(subscriptionId: string, chargeOn: string, email: string, productName: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.subscriptionCycle.upsert({
        where: { subscriptionId_chargeOn: { subscriptionId, chargeOn: isoToDbDate(chargeOn) } },
        create: { subscriptionId, chargeOn: isoToDbDate(chargeOn), status: 'REMINDED', remindedAt: new Date() },
        update: { status: 'REMINDED', remindedAt: new Date() },
      });
      await this.audit.record(
        { actor, action: 'subscription.reminder_sent', entity: 'Subscription', entityId: subscriptionId, data: { chargeOn } },
        tx,
      );
    });
    await this.notifications.send({
      channel: 'email',
      to: email,
      template: 'subscription.reminder',
      data: { subscriptionId, chargeOn, productName, manageUrl: '/account/subscriptions' },
    });
  }

  /**
   * Charge a renewal that failed again, e.g. right after the customer saved a new card.
   * The next charge date was already moved on when it first failed, so it isn't moved again.
   */
  async retryCycle(subscriptionId: string, chargeOn: string, now: Date = new Date()) {
    return this.renew(subscriptionId, chargeOn, now, false);
  }

  /**
   * Create the renewal order for one cycle, reserve stock, advance the next charge date,
   * then ask the provider to charge. Out of stock → the cycle fails and the customer is told.
   */
  private async renew(
    subscriptionId: string,
    chargeOn: string,
    now: Date,
    advanceDate = true,
  ): Promise<{ ok: true; orderNumber: string } | { ok: false; reason: string }> {
    const placed = await this.prisma.$transaction(
      async (tx) => {
        const sub = await tx.subscription.findUniqueOrThrow({
          where: { id: subscriptionId },
          include: { customer: true, variant: true },
        });
        const nextCharge = advanceChargeDate(chargeOn, fromDb<SubscriptionFrequency>(sub.frequency));
        const cycleKey = { subscriptionId_chargeOn: { subscriptionId, chargeOn: isoToDbDate(chargeOn) } };

        await this.inventory.lockVariants(tx, [sub.variantId]);
        const { products } = await this.catalog.snapshot(tx);
        const product = products.find((p) => p.variants.some((v) => v.sku === sub.variant.sku));
        const variant = product?.variants.find((v) => v.sku === sub.variant.sku);

        const advance = async () => {
          if (!advanceDate) return;
          await tx.subscription.update({ where: { id: subscriptionId }, data: { nextChargeOn: isoToDbDate(nextCharge) } });
          await tx.subscriptionCycle.upsert({
            where: { subscriptionId_chargeOn: { subscriptionId, chargeOn: isoToDbDate(nextCharge) } },
            create: { subscriptionId, chargeOn: isoToDbDate(nextCharge), status: 'SCHEDULED' },
            update: {},
          });
        };

        if (!product || !variant || variant.stock < sub.quantity) {
          const reason = !product ? 'Coffee no longer on sale' : 'Out of stock';
          await tx.subscriptionCycle.upsert({
            where: cycleKey,
            create: { subscriptionId, chargeOn: isoToDbDate(chargeOn), status: 'FAILED', note: reason },
            update: { status: 'FAILED', note: reason },
          });
          await advance();
          await this.audit.record(
            { actor, action: 'subscription.renewal_failed', entity: 'Subscription', entityId: subscriptionId, data: { chargeOn, reason, nextCharge } },
            tx,
          );
          return {
            ok: false as const,
            reason,
            email: sub.customer.email,
            customerName: sub.customer.fullName || sub.customer.email,
            productName: product?.name ?? '',
          };
        }

        const line: CartLine = {
          key: '',
          productSlug: product.slug,
          sku: variant.sku,
          grind: fromDb<Grind>(sub.grind),
          quantity: sub.quantity,
          purchase: 'subscription',
          frequency: fromDb<SubscriptionFrequency>(sub.frequency),
        };
        line.key = cartLineKey(line);
        const totals = priceCart([line], products, fromDb<DeliveryZoneId>(sub.deliveryZone));
        const pl = totals.lines[0];

        const orderNumber = await nextNumber(tx, 'BS', now);
        const order = await tx.order.create({
          data: {
            number: orderNumber,
            customerId: sub.customerId,
            source: 'SUBSCRIPTION_RENEWAL',
            subscriptionId,
            currency: totals.total.currency,
            subtotalAmount: totals.subtotal.amount,
            discountAmount: totals.discount.amount,
            deliveryFeeAmount: totals.deliveryFee.amount,
            totalAmount: totals.total.amount,
            paymentMethod: sub.paymentMethod,
            deliveryZone: sub.deliveryZone,
            deliveryLine1: sub.deliveryLine1,
            deliverySuburb: sub.deliverySuburb,
            deliveryState: sub.deliveryState,
            deliveryPostcode: sub.deliveryPostcode,
            deliveryDistrict: sub.deliveryDistrict,
            deliveryArea: sub.deliveryArea,
            deliveryDirections: sub.deliveryDirections,
            lines: {
              create: {
                variantId: sub.variantId,
                sku: variant.sku,
                productName: product.name,
                weightGrams: variant.weightGrams,
                grind: sub.grind,
                quantity: sub.quantity,
                unitPriceAmount: pl.unitPrice.amount,
                discountAmount: pl.discount.amount,
                lineTotalAmount: pl.lineTotal.amount - pl.discount.amount,
                purchase: 'subscription',
                frequency: sub.frequency,
              },
            },
          },
        });
        await this.inventory.reserve(tx, order.id, [{ variantId: sub.variantId, quantity: sub.quantity }], actor.id);
        await tx.subscriptionCycle.upsert({
          where: cycleKey,
          create: { subscriptionId, chargeOn: isoToDbDate(chargeOn), status: 'CHARGED', orderId: order.id },
          update: { status: 'CHARGED', orderId: order.id },
        });
        await advance();
        await this.audit.record(
          {
            actor,
            action: 'subscription.renewed',
            entity: 'Subscription',
            entityId: subscriptionId,
            data: { chargeOn, orderNumber, total: totals.total.amount, nextCharge },
          },
          tx,
        );
        return {
          ok: true as const,
          orderId: order.id,
          orderNumber,
          total: totals.total,
          method: fromDb<PaymentMethod>(sub.paymentMethod),
          frequency: fromDb<SubscriptionFrequency>(sub.frequency),
          customer: {
            fullName: sub.customer.fullName,
            email: sub.customer.email,
            phone: sub.customer.phone,
            providerCustomerId: sub.customer.stripeCustomerId,
          },
          savedMethodToken: sub.savedPaymentMethodId,
          productName: product.name,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15_000 },
    );

    if (!placed.ok) {
      await this.notifications.send({
        channel: 'email',
        to: placed.email,
        template: 'subscription.renewal-failed',
        data: { subscriptionId, chargeOn, reason: placed.reason, productName: placed.productName },
      });
      await this.notifications.alertStaff('payments', 'staff.renewal-failed', {
        customerName: placed.customerName,
        email: placed.email,
        reason: placed.reason,
      });
      return { ok: false, reason: placed.reason };
    }

    const orderCtx = {
      orderId: placed.orderId,
      orderNumber: placed.orderNumber,
      amount: placed.total,
      method: placed.method,
      customer: placed.customer,
    };
    try {
      const intent = await this.provider.chargeSavedMethod(
        { subscriptionId, frequency: placed.frequency, method: placed.method, savedMethodToken: placed.savedMethodToken },
        orderCtx,
      );
      await this.payments.recordIntent(placed.orderId, placed.method, placed.total, intent, actor);
      // The customer's "order received" email goes out when the payment is confirmed.
    } catch (err) {
      const reason = `Payment could not be taken: ${(err as Error).message}`;
      await this.prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: placed.orderId },
          data: { status: 'cancelled', cancelledAt: new Date(), cancelReason: reason },
        });
        await this.inventory.releaseReservations(tx, placed.orderId, actor.id, reason);
        await tx.subscriptionCycle.updateMany({ where: { orderId: placed.orderId }, data: { status: 'FAILED', note: reason } });
        await this.audit.record({ actor, action: 'subscription.renewal_failed', entity: 'Subscription', entityId: subscriptionId, data: { reason } }, tx);
      });
      await this.notifications.send({
        channel: 'email',
        to: placed.customer.email,
        template: 'subscription.renewal-failed',
        data: { subscriptionId, chargeOn, reason: (err as Error).message, productName: placed.productName },
      });
      await this.notifications.alertStaff('payments', 'staff.renewal-failed', {
        customerName: placed.customer.fullName || placed.customer.email,
        email: placed.customer.email,
        reason,
      });
      return { ok: false, reason };
    }

    return { ok: true, orderNumber: placed.orderNumber };
  }
}
