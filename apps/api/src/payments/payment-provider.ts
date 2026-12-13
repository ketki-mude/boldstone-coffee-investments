import type { Money, PaymentMethod, SubscriptionFrequency } from '@boldstone/shared';

/** DI token for the active payment provider (chosen with the PAYMENT_PROVIDER env var). */
export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export interface PaymentOrderContext {
  orderId: string;
  orderNumber: string;
  amount: Money;
  method: PaymentMethod;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    /** The provider's id for this customer (Stripe cus_…), when we already have one. */
    providerCustomerId?: string | null;
  };
  /** The order starts a subscription: keep the card so renewals can be charged automatically. */
  saveMethodForRenewals?: boolean;
}

export interface SubscriptionChargeContext {
  subscriptionId: string;
  frequency: SubscriptionFrequency;
  method: PaymentMethod;
  /** Provider token for the card saved at the first payment (Stripe pm_…). */
  savedMethodToken?: string | null;
}

export interface PaymentIntentResult {
  provider: string;
  /**
   * Always PENDING for real gateways: the order only becomes paid when the provider's
   * verified webhook arrives (see PaymentsService.confirm).
   */
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED';
  /** Our payment reference (for Stripe: the PaymentIntent id, pi_…). */
  reference: string;
  /** What the customer should do next, shown on the confirmation page and in messages. */
  instructions: string;
  /** For card payments in the browser: the secret the checkout page uses to show the card form. */
  clientSecret?: string;
  /** The provider's customer id, so we can store it on our Customer. */
  providerCustomerId?: string;
  raw?: Record<string, unknown>;
}

export interface WebhookResult {
  /** Our payment reference (PaymentIntent id). */
  reference: string;
  /** REFUNDED covers full and part refunds; refundedAmount says how much in total. */
  status: 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  /** Card saved for future renewals (Stripe pm_…), when the customer agreed to it. */
  savedMethodToken?: string;
  /** For REFUNDED: everything refunded so far, in minor units. */
  refundedAmount?: number;
  raw: Record<string, unknown>;
}

export interface RefundResult {
  refundId: string;
  status: string;
}

/** What happened when we tried to call off an unpaid payment. */
export type CancelOutcome = 'cancelled' | 'already-paid' | 'not-cancellable';

export interface CardSetup {
  /** For the browser's card form (Stripe SetupIntent client secret). */
  clientSecret: string;
  /** Our reference for the setup (SetupIntent id). */
  reference: string;
  providerCustomerId: string;
}

/** A verified webhook event that doesn't change any payment (we acknowledge it and move on). */
export const IGNORED_EVENT = Symbol('IGNORED_EVENT');

/**
 * Every payment gateway implements this. Checkout, renewals and webhooks only talk to this
 * interface, so switching providers is a config change (PAYMENT_PROVIDER).
 *
 * Rule: an order becomes "paid" only through PaymentsService.confirm(), which is reached from
 * a verified provider webhook (or, for manual payments, a staff confirmation).
 */
export interface PaymentProvider {
  readonly name: string;
  createPayment(order: PaymentOrderContext): Promise<PaymentIntentResult>;
  /**
   * Verify the signature against the raw request body and translate the provider's payload.
   * Throw if it can't be verified. Return IGNORED_EVENT for events we don't act on.
   */
  handleWebhook(rawBody: Buffer | undefined, signature: string | undefined): Promise<WebhookResult | typeof IGNORED_EVENT>;
  /** Charge a subscription renewal on the saved card. Throws if the charge can't be made. */
  chargeSavedMethod(subscription: SubscriptionChargeContext, order: PaymentOrderContext): Promise<PaymentIntentResult>;
  /** Send money back (full or part). idempotencyKey stops a double click refunding twice. */
  refund(reference: string, amount: number, idempotencyKey: string): Promise<RefundResult>;
  /** Call off a payment that hasn't gone through (unpaid checkout expiring). */
  cancelPayment(reference: string): Promise<CancelOutcome>;
  /** Start saving a new card for renewals (customer's "Update card"). */
  startCardSetup(customer: PaymentOrderContext['customer']): Promise<CardSetup>;
  /** After the browser confirmed the setup: check it belongs to this customer and return the saved card token. */
  finishCardSetup(reference: string, providerCustomerId: string): Promise<string>;
}
