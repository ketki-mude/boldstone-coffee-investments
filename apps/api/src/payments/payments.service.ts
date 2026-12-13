import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Money } from '@boldstone/shared';
import type { Prisma } from '../generated/prisma/client.js';
import type { Actor } from '../common/actor.js';
import { toDb } from '../common/enum-map.js';
import { AuditService } from '../audit/audit.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { type Db, PrismaService } from '../prisma/prisma.service.js';
import { IGNORED_EVENT, PAYMENT_PROVIDER, type PaymentIntentResult, type PaymentProvider } from './payment-provider.js';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
    private readonly audit: AuditService,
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

  /** Verified provider webhook → confirm or fail the payment. */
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
  ): Promise<{ orderNumber: string; alreadyConfirmed: boolean }> {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { reference }, include: { order: true } });
      if (!payment) throw new NotFoundException(`No payment with reference "${reference}"`);
      if (payment.status === 'SUCCEEDED') return { orderNumber: payment.order.number, alreadyConfirmed: true };

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'SUCCEEDED', confirmedAt: new Date(), ...(raw ? { raw: raw as Prisma.InputJsonValue } : {}) },
      });
      if (payment.order.status === 'awaiting_payment') {
        await tx.order.update({ where: { id: payment.orderId }, data: { status: 'paid' } });
        await this.inventory.convertReservationsToSale(tx, payment.orderId, actor.id);
      }
      if (savedMethodToken) {
        // The first payment saved the card: subscriptions started by this order renew with it.
        await tx.subscription.updateMany({
          where: { originOrderId: payment.orderId },
          data: { savedPaymentMethodId: savedMethodToken },
        });
      }
      await this.audit.record(
        { actor, action: 'payment.confirmed', entity: 'Order', entityId: payment.orderId, data: { reference, orderNumber: payment.order.number } },
        tx,
      );
      return { orderNumber: payment.order.number, alreadyConfirmed: false };
    });
  }

  async fail(reference: string, actor: Actor, raw?: Record<string, unknown>): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { reference } });
      if (!payment) throw new NotFoundException(`No payment with reference "${reference}"`);
      if (payment.status !== 'PENDING') return;
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', ...(raw ? { raw: raw as Prisma.InputJsonValue } : {}) },
      });
      await tx.subscriptionCycle.updateMany({ where: { orderId: payment.orderId }, data: { status: 'FAILED', note: 'Payment failed' } });
      await this.audit.record({ actor, action: 'payment.failed', entity: 'Order', entityId: payment.orderId, data: { reference } }, tx);
    });
  }
}
