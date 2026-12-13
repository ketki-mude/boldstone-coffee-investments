import { BadRequestException, Injectable } from '@nestjs/common';
import { formatMoney } from '@boldstone/shared';
import type {
  CancelOutcome,
  CardSetup,
  IGNORED_EVENT,
  PaymentIntentResult,
  RefundResult,
  PaymentOrderContext,
  PaymentProvider,
  SubscriptionChargeContext,
  WebhookResult,
} from './payment-provider.js';

/**
 * Fallback provider for local development without Stripe keys (PAYMENT_PROVIDER=manual).
 * Nothing is charged: every payment starts PENDING and is confirmed with
 * `npm run payments:confirm -- <reference>`.
 */
@Injectable()
export class ManualPaymentProvider implements PaymentProvider {
  readonly name = 'manual';

  async createPayment(order: PaymentOrderContext): Promise<PaymentIntentResult> {
    return {
      provider: this.name,
      status: 'PENDING',
      reference: `PAY-${order.orderNumber}`,
      instructions: this.instructionsFor(order),
      raw: { mode: 'manual' },
    };
  }

  async handleWebhook(): Promise<WebhookResult | typeof IGNORED_EVENT> {
    throw new BadRequestException('Manual payments are confirmed by staff in the back office, not by webhook.');
  }

  async chargeSavedMethod(sub: SubscriptionChargeContext, order: PaymentOrderContext): Promise<PaymentIntentResult> {
    return {
      provider: this.name,
      status: 'PENDING',
      reference: `PAY-${order.orderNumber}`,
      instructions: this.instructionsFor(order, true),
      raw: { mode: 'manual', subscriptionId: sub.subscriptionId },
    };
  }

  async refund(reference: string, amount: number): Promise<RefundResult> {
    // Nothing was charged through a gateway: staff pay the money back themselves.
    return { refundId: `manual-refund-${reference}-${amount}`, status: 'succeeded' };
  }

  async cancelPayment(): Promise<CancelOutcome> {
    return 'cancelled';
  }

  async startCardSetup(): Promise<CardSetup> {
    throw new BadRequestException('Saving a card needs Stripe (PAYMENT_PROVIDER=stripe).');
  }

  async finishCardSetup(): Promise<string> {
    throw new BadRequestException('Saving a card needs Stripe (PAYMENT_PROVIDER=stripe).');
  }

  private instructionsFor(order: PaymentOrderContext, renewal = false): string {
    const what = renewal ? `your next coffee delivery (${order.orderNumber})` : `order ${order.orderNumber}`;
    return `We'll email a secure card payment link for ${formatMoney(order.amount)} to ${order.customer.email} for ${what}.`;
  }
}
