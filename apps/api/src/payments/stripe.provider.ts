import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import Stripe from 'stripe';
import { formatMoney } from '@boldstone/shared';
import {
  type CancelOutcome,
  type CardSetup,
  IGNORED_EVENT,
  type PaymentIntentResult,
  type RefundResult,
  type PaymentOrderContext,
  type PaymentProvider,
  type SubscriptionChargeContext,
  type WebhookResult,
} from './payment-provider.js';

export interface StripeProviderConfig {
  secretKey: string;
  webhookSecret: string;
}

/**
 * Card payments with Stripe (cards, Apple Pay, Google Pay).
 *
 * Checkout: we create a PaymentIntent, the browser shows Stripe's card form with its client secret,
 * and the customer pays on our page. Card numbers never touch our servers.
 * The order is marked paid ONLY when Stripe's signed `payment_intent.succeeded` webhook arrives.
 *
 * Subscriptions: the first payment saves the card (setup_future_usage: off_session). Our own
 * subscription job then charges that saved card for each renewal, so no Stripe Billing is needed.
 */
@Injectable()
export class StripePaymentProvider implements PaymentProvider {
  readonly name = 'stripe';
  private readonly logger = new Logger(StripePaymentProvider.name);
  private readonly stripe: Stripe;

  constructor(
    private readonly config: StripeProviderConfig,
    stripe?: Stripe,
  ) {
    this.stripe = stripe ?? new Stripe(config.secretKey);
  }

  async createPayment(order: PaymentOrderContext): Promise<PaymentIntentResult> {
    const customerId = await this.ensureCustomer(order.customer);
    const intent = await this.stripe.paymentIntents.create(
      {
        amount: order.amount.amount,
        currency: order.amount.currency.toLowerCase(),
        customer: customerId,
        receipt_email: order.customer.email,
        description: `Boldstone order ${order.orderNumber}`,
        metadata: { orderNumber: order.orderNumber, orderId: order.orderId },
        automatic_payment_methods: { enabled: true },
        ...(order.saveMethodForRenewals ? { setup_future_usage: 'off_session' as const } : {}),
      },
      // Retrying the same order never creates a second charge.
      { idempotencyKey: `order-${order.orderId}` },
    );
    if (!intent.client_secret) throw new Error('Stripe did not return a client secret');
    return {
      provider: this.name,
      status: 'PENDING',
      reference: intent.id,
      clientSecret: intent.client_secret,
      providerCustomerId: customerId,
      instructions: `Pay ${formatMoney(order.amount)} by card to complete order ${order.orderNumber}.`,
      raw: { paymentIntent: intent.id, status: intent.status },
    };
  }

  async chargeSavedMethod(sub: SubscriptionChargeContext, order: PaymentOrderContext): Promise<PaymentIntentResult> {
    if (!sub.savedMethodToken || !order.customer.providerCustomerId) {
      throw new Error('No saved card for this subscription');
    }
    // Off-session: the customer isn't on the site. Stripe throws if the bank asks for authentication,
    // and the caller then marks the renewal as failed and lets the customer know.
    const intent = await this.stripe.paymentIntents.create(
      {
        amount: order.amount.amount,
        currency: order.amount.currency.toLowerCase(),
        customer: order.customer.providerCustomerId,
        payment_method: sub.savedMethodToken,
        off_session: true,
        confirm: true,
        receipt_email: order.customer.email,
        description: `Boldstone subscription delivery ${order.orderNumber}`,
        metadata: { orderNumber: order.orderNumber, orderId: order.orderId, subscriptionId: sub.subscriptionId },
      },
      { idempotencyKey: `renewal-${order.orderId}` },
    );
    return {
      provider: this.name,
      // Even when the charge succeeds straight away, the webhook marks the order paid.
      status: 'PENDING',
      reference: intent.id,
      instructions: `We charged ${formatMoney(order.amount)} to your saved card for ${order.orderNumber}.`,
      raw: { paymentIntent: intent.id, status: intent.status },
    };
  }

  async handleWebhook(rawBody: Buffer | undefined, signature: string | undefined): Promise<WebhookResult | typeof IGNORED_EVENT> {
    if (!rawBody || !signature) throw new BadRequestException('Missing Stripe signature');
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, this.config.webhookSecret);
    } catch {
      throw new BadRequestException('Invalid Stripe signature');
    }

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const intent = event.data.object;
        const pm = intent.payment_method;
        return {
          reference: intent.id,
          status: 'SUCCEEDED',
          ...(intent.setup_future_usage && pm ? { savedMethodToken: typeof pm === 'string' ? pm : pm.id } : {}),
          raw: { event: event.id, type: event.type, amount: intent.amount, currency: intent.currency },
        };
      }
      case 'payment_intent.payment_failed': {
        const intent = event.data.object;
        return {
          reference: intent.id,
          status: 'FAILED',
          raw: {
            event: event.id,
            type: event.type,
            code: intent.last_payment_error?.code ?? null,
            message: intent.last_payment_error?.message ?? null,
          },
        };
      }
      case 'charge.refunded': {
        // Covers refunds from our admin and from the Stripe Dashboard (full or part).
        const charge = event.data.object;
        const pi = charge.payment_intent;
        if (!pi) return IGNORED_EVENT;
        return {
          reference: typeof pi === 'string' ? pi : pi.id,
          status: 'REFUNDED',
          refundedAmount: charge.amount_refunded,
          raw: { event: event.id, type: event.type, amountRefunded: charge.amount_refunded, charge: charge.id },
        };
      }
      default:
        this.logger.debug(`Ignoring Stripe event ${event.type}`);
        return IGNORED_EVENT;
    }
  }

  async refund(reference: string, amount: number, idempotencyKey: string): Promise<RefundResult> {
    const refund = await this.stripe.refunds.create(
      { payment_intent: reference, amount, reason: 'requested_by_customer' },
      { idempotencyKey },
    );
    return { refundId: refund.id, status: refund.status ?? 'pending' };
  }

  async cancelPayment(reference: string): Promise<CancelOutcome> {
    const intent = await this.stripe.paymentIntents.retrieve(reference);
    if (intent.status === 'succeeded' || intent.status === 'processing') return 'already-paid';
    if (intent.status === 'canceled') return 'cancelled';
    try {
      await this.stripe.paymentIntents.cancel(reference, { cancellation_reason: 'abandoned' });
      return 'cancelled';
    } catch (err) {
      this.logger.warn(`Could not cancel ${reference}: ${(err as Error).message}`);
      return 'not-cancellable';
    }
  }

  async startCardSetup(customer: PaymentOrderContext['customer']): Promise<CardSetup> {
    const customerId = await this.ensureCustomer(customer);
    const setup = await this.stripe.setupIntents.create({
      customer: customerId,
      usage: 'off_session',
      automatic_payment_methods: { enabled: true },
    });
    if (!setup.client_secret) throw new Error('Stripe did not return a client secret');
    return { clientSecret: setup.client_secret, reference: setup.id, providerCustomerId: customerId };
  }

  async finishCardSetup(reference: string, providerCustomerId: string): Promise<string> {
    const setup = await this.stripe.setupIntents.retrieve(reference);
    const owner = typeof setup.customer === 'string' ? setup.customer : setup.customer?.id;
    if (owner !== providerCustomerId) throw new BadRequestException('This card setup belongs to someone else.');
    if (setup.status !== 'succeeded' || !setup.payment_method) {
      throw new BadRequestException('The card was not saved. Please try again.');
    }
    return typeof setup.payment_method === 'string' ? setup.payment_method : setup.payment_method.id;
  }

  private async ensureCustomer(customer: PaymentOrderContext['customer']): Promise<string> {
    if (customer.providerCustomerId) return customer.providerCustomerId;
    const created = await this.stripe.customers.create(
      { email: customer.email, name: customer.fullName, phone: customer.phone },
      { idempotencyKey: `customer-${customer.email}` },
    );
    return created.id;
  }
}
