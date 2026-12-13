import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { type Money, formatMoney, money } from '@boldstone/shared';
import type { Prisma } from '../generated/prisma/client.js';
import type { Currency } from '../generated/prisma/enums.js';
import type { Actor } from '../common/actor.js';
import { toDb } from '../common/enum-map.js';
import { AuditService } from '../audit/audit.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { type Db, PrismaService } from '../prisma/prisma.service.js';
import { IGNORED_EVENT, PAYMENT_PROVIDER, type PaymentIntentResult, type PaymentProvider } from './payment-provider.js';

const m = (amount: number, currency: Currency): Money => money(amount, currency);

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  get providerName(): string {
    return this.provider.name;
  }

  /** Store what the provider returned when a payment was started. */
  async recordIntent(
    orderId: string,
    method: string,
    amount: Money,
    intent: PaymentIntentResult,
    actor: Actor,
    db: Db = this.prisma,
  ): Promise<void> {
    const payment = await db.payment.create({
      data: {
        orderId,
        provider: intent.provider,
        method: toDb(method),
        status: intent.status,
        reference: intent.reference,
        amount: amount.amount,
        currency: amount.currency,
        instructions: intent.instructions,
        ...(intent.raw ? { raw: intent.raw as Prisma.InputJsonValue } : {}),
      },
    });
    await this.audit.record(
      { actor, action: 'payment.created', entity: 'Payment', entityId: payment.id, data: { reference: intent.reference, provider: intent.provider, status: intent.status } },
      db,
    );
  }

  /** Verified provider webhook → confirm, fail or record a refund. */
  async handleWebhook(
    providerName: string,
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ): Promise<{ received: true; reference?: string; status?: string }> {
    if (providerName !== this.provider.name) {
      throw new NotFoundException(`Payment provider "${providerName}" is not active`);
    }
    const result = await this.provider.handleWebhook(rawBody, signature);
    if (result === IGNORED_EVENT) return { received: true };

    const known = await this.prisma.payment.findUnique({ where: { reference: result.reference }, select: { id: true } });
    if (!known) {
      // Not one of ours (e.g. a payment made in the Stripe dashboard). Acknowledge so Stripe stops retrying.
      this.logger.warn(`Webhook for unknown payment ${result.reference}`);
      return { received: true };
    }

    const actor: Actor = { type: 'SYSTEM', id: `webhook:${providerName}` };
    if (result.status === 'SUCCEEDED') await this.confirm(result.reference, actor, result.raw, result.savedMethodToken);
    else if (result.status === 'REFUNDED') await this.recordRefund(result.reference, result.refundedAmount ?? 0, actor, result.raw);
    else await this.fail(result.reference, actor, result.raw);
    return { received: true, reference: result.reference, status: result.status };
  }

  /**
   * The ONLY path that marks an order as paid. Converts the stock reservation into a sale.
   * Idempotent: confirming an already-confirmed payment does nothing.
   */
  async confirm(
    reference: string,
    actor: Actor,
    raw?: Record<string, unknown>,
    savedMethodToken?: string,
    now: Date = new Date(),
  ): Promise<{ orderNumber: string; alreadyConfirmed: boolean }> {
    const outcome = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { reference },
        include: { order: { include: { customer: true, lines: true } } },
      });
      if (!payment) throw new NotFoundException(`No payment with reference "${reference}"`);
      if (payment.status === 'SUCCEEDED' || payment.status === 'REFUNDED') {
        return { orderNumber: payment.order.number, alreadyConfirmed: true as const };
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'SUCCEEDED', confirmedAt: now, ...(raw ? { raw: raw as Prisma.InputJsonValue } : {}) },
      });
      const order = payment.order;
      const paidAfterCancel = order.status === 'cancelled';
      if (order.status === 'awaiting_payment') {
        await tx.order.update({ where: { id: order.id }, data: { status: 'paid', paidAt: now } });
        await this.inventory.convertReservationsToSale(tx, order.id, actor.id);
      }
      if (savedMethodToken) {
        // The first payment saved the card: subscriptions started by this order renew with it.
        await tx.subscription.updateMany({
          where: { originOrderId: order.id },
          data: { savedPaymentMethodId: savedMethodToken },
        });
      }
      await this.audit.record(
        { actor, action: 'payment.confirmed', entity: 'Order', entityId: order.id, data: { reference, orderNumber: order.number } },
        tx,
      );
      return { orderNumber: order.number, alreadyConfirmed: false as const, order, paidAfterCancel };
    });

    if (!outcome.alreadyConfirmed) {
      const { order } = outcome;
      const total = formatMoney(m(order.totalAmount, order.currency));
      if (outcome.paidAfterCancel) {
        await this.notifications.alertStaff('orders', 'staff.paid-after-cancel', { orderNumber: order.number, total });
      } else {
        await this.notifications.send({
          channel: 'email',
          to: order.customer.email,
          template: 'order.received',
          data: { orderNumber: order.number, total, firstName: order.customer.fullName.split(' ')[0] },
        });
        await this.notifications.alertStaff('orders', 'staff.new-order', {
          orderNumber: order.number,
          total,
          customerName: order.customer.fullName || order.customer.email,
          items: order.lines.map((l) => `${l.quantity} × ${l.productName} ${l.weightGrams} g`).join(', '),
        });
        await this.inventory.alertIfLow(order.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })));
      }
    }
    return { orderNumber: outcome.orderNumber, alreadyConfirmed: outcome.alreadyConfirmed };
  }

  /**
   * Payment declined. A checkout order stays open so the customer can try another card
   * (the unpaid-order job cancels it after an hour). A subscription renewal is cancelled,
   * its stock released, and the customer is asked to update their card.
   */
  async fail(reference: string, actor: Actor, raw?: Record<string, unknown>): Promise<void> {
    const failed = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { reference },
        include: { order: { include: { customer: true, lines: true } } },
      });
      if (!payment) throw new NotFoundException(`No payment with reference "${reference}"`);
      if (payment.status !== 'PENDING') return null;
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', ...(raw ? { raw: raw as Prisma.InputJsonValue } : {}) },
      });
      const reason = typeof raw?.message === 'string' ? raw.message : 'The card was declined';
      await tx.subscriptionCycle.updateMany({ where: { orderId: payment.orderId }, data: { status: 'FAILED', note: reason } });
      await this.audit.record({ actor, action: 'payment.failed', entity: 'Order', entityId: payment.orderId, data: { reference, reason } }, tx);

      const order = payment.order;
      if (order.source === 'SUBSCRIPTION_RENEWAL' && order.status === 'awaiting_payment') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'cancelled', cancelledAt: new Date(), cancelReason: `Renewal payment failed: ${reason}` },
        });
        await this.inventory.releaseReservations(tx, order.id, actor.id, 'Renewal payment failed');
        return { order, reason };
      }
      return null;
    });

    if (failed) {
      const productName = failed.order.lines[0]?.productName ?? '';
      await this.notifications.send({
        channel: 'email',
        to: failed.order.customer.email,
        template: 'subscription.renewal-failed',
        data: { productName, reason: failed.reason },
      });
      await this.notifications.alertStaff('payments', 'staff.renewal-failed', {
        customerName: failed.order.customer.fullName || failed.order.customer.email,
        email: failed.order.customer.email,
        reason: failed.reason,
      });
    }
  }

  /** Refund reported by the gateway (from our admin or the Stripe Dashboard). Idempotent. */
  async recordRefund(reference: string, totalRefunded: number, actor: Actor, raw?: Record<string, unknown>): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { reference } });
      if (!payment) throw new NotFoundException(`No payment with reference "${reference}"`);
      if (totalRefunded <= payment.refundedAmount) return;
      const full = totalRefunded >= payment.amount;
      await tx.payment.update({
        where: { id: payment.id },
        data: { refundedAmount: totalRefunded, ...(full ? { status: 'REFUNDED' } : {}) },
      });
      await this.audit.record(
        {
          actor,
          action: 'payment.refunded',
          entity: 'Order',
          entityId: payment.orderId,
          data: { reference, refunded: totalRefunded - payment.refundedAmount, totalRefunded, full, ...(raw ? { event: raw.event as string } : {}) },
        },
        tx,
      );
    });
  }
}
