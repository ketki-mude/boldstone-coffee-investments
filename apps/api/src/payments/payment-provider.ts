import type { Money, PaymentMethod, SubscriptionFrequency } from '@boldstone/shared';

/** DI token for the active payment provider (chosen with the PAYMENT_PROVIDER env var). */
export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export interface PaymentOrderContext {
  orderId: string;
  orderNumber: string;
  amount: Money;
  method: PaymentMethod;
  customer: { fullName: string; email: string; phone: string };
}

export interface SubscriptionChargeContext {
  subscriptionId: string;
  frequency: SubscriptionFrequency;
  method: PaymentMethod;
  /** Provider token for a saved card / mobile-money mandate, when the provider supports it. */
  savedMethodToken?: string;
}

export interface PaymentIntentResult {
  provider: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
  /** Our payment reference (also sent to the provider as tx_ref / merchant reference). */
  reference: string;
  /** What the customer should do next, shown on the confirmation page and in messages. */
  instructions: string;
  raw?: Record<string, unknown>;
}

export interface WebhookResult {
  reference: string;
  status: 'SUCCEEDED' | 'FAILED';
  raw: Record<string, unknown>;
}

/**
 * Every payment gateway implements this. Checkout, renewals and webhooks only talk to this
 * interface, so switching from manual payments to Flutterwave / Pesapal is a config change.
 *
 * Rule: an order becomes "paid" only through PaymentsService.confirm(), which is reached from
 * a verified provider webhook (or, for manual payments, a staff confirmation in the back office).
 */
export interface PaymentProvider {
  readonly name: string;
  createPayment(order: PaymentOrderContext): Promise<PaymentIntentResult>;
  /** Verify the signature and translate the provider's payload. Throw if it can't be verified. */
  handleWebhook(payload: unknown, signature: string | undefined): Promise<WebhookResult>;
  /** Charge a subscription renewal (auto-charge a saved card, or push a mobile-money prompt). */
  chargeSavedMethod(subscription: SubscriptionChargeContext, order: PaymentOrderContext): Promise<PaymentIntentResult>;
}
