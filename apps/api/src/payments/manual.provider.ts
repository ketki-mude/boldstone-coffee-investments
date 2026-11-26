import { BadRequestException, Injectable } from '@nestjs/common';
import { formatMoney } from '@boldstone/shared';
import type {
  PaymentIntentResult,
  PaymentOrderContext,
  PaymentProvider,
  SubscriptionChargeContext,
  WebhookResult,
} from './payment-provider.js';

/**
 * Launch-time provider while the company registration (and so the gateway account) is pending.
 * Nothing is charged automatically: every payment starts PENDING and the team confirms it in the
 * back office once the money arrives (mobile money, card link or cash on delivery).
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

  async handleWebhook(): Promise<WebhookResult> {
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

  private instructionsFor(order: PaymentOrderContext, renewal = false): string {
    const amount = formatMoney(order.amount);
    const what = renewal ? `your next coffee delivery (${order.orderNumber})` : `order ${order.orderNumber}`;
    switch (order.method) {
      case 'mtn-momo':
        return `We'll send an MTN Mobile Money payment request for ${amount} to ${order.customer.phone} for ${what}. Approve it with your PIN and we'll start roasting.`;
      case 'airtel-money':
        return `We'll send an Airtel Money payment request for ${amount} to ${order.customer.phone} for ${what}. Approve it with your PIN and we'll start roasting.`;
      case 'card':
        return `Card payments are being connected. We'll email a secure payment link for ${amount} to ${order.customer.email} for ${what}.`;
      case 'cash-on-delivery':
        return `Pay ${amount} in cash or mobile money when ${what} arrives. We'll call ${order.customer.phone} before delivery.`;
    }
  }
}
