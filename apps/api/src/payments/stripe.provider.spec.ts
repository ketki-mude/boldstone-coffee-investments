import { describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';
import { dollars } from '@boldstone/shared';
import { IGNORED_EVENT, type PaymentOrderContext } from './payment-provider.js';
import { StripePaymentProvider } from './stripe.provider.js';

const WEBHOOK_SECRET = 'whsec_test_secret';
const realStripe = new Stripe('sk_test_not_used');

/** A webhook exactly as Stripe would send it, signed with our test secret. */
function signed(type: string, object: Record<string, unknown>) {
  const payload = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object } });
  const header = realStripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
  return { body: Buffer.from(payload), header };
}

type StripeCall = (...args: unknown[]) => Promise<unknown>;

function providerWith(fake?: { create?: StripeCall; customer?: StripeCall }) {
  const paymentIntentsCreate = vi.fn<StripeCall>(
    fake?.create ?? (async () => ({ id: 'pi_1', client_secret: 'pi_1_secret', status: 'requires_payment_method' })),
  );
  const customersCreate = vi.fn<StripeCall>(fake?.customer ?? (async () => ({ id: 'cus_1' })));
  const client = {
    paymentIntents: { create: paymentIntentsCreate },
    customers: { create: customersCreate },
    webhooks: realStripe.webhooks,
  } as unknown as Stripe;
  const provider = new StripePaymentProvider({ secretKey: 'sk_test_not_used', webhookSecret: WEBHOOK_SECRET }, client);
  return { provider, paymentIntentsCreate, customersCreate };
}

const order: PaymentOrderContext = {
  orderId: 'ord_1',
  orderNumber: 'BS-2612-0001',
  amount: dollars(84.55),
  method: 'card',
  customer: { fullName: 'Jane Citizen', email: 'jane@example.com', phone: '0412 345 678' },
};

describe('StripePaymentProvider.createPayment', () => {
  it('creates an AUD PaymentIntent for a new customer and returns the client secret', async () => {
    const { provider, paymentIntentsCreate, customersCreate } = providerWith();
    const result = await provider.createPayment(order);

    expect(customersCreate).toHaveBeenCalledOnce();
    const [params, options] = paymentIntentsCreate.mock.calls[0] as unknown as [Stripe.PaymentIntentCreateParams, { idempotencyKey: string }];
    expect(params).toMatchObject({ amount: 8455, currency: 'aud', customer: 'cus_1', automatic_payment_methods: { enabled: true } });
    expect(params.setup_future_usage).toBeUndefined();
    expect(options.idempotencyKey).toBe('order-ord_1');
    expect(result).toMatchObject({ status: 'PENDING', reference: 'pi_1', clientSecret: 'pi_1_secret', providerCustomerId: 'cus_1' });
  });

  it('saves the card when the order starts a subscription, and reuses a known customer', async () => {
    const { provider, paymentIntentsCreate, customersCreate } = providerWith();
    await provider.createPayment({
      ...order,
      saveMethodForRenewals: true,
      customer: { ...order.customer, providerCustomerId: 'cus_known' },
    });
    expect(customersCreate).not.toHaveBeenCalled();
    const [params] = paymentIntentsCreate.mock.calls[0] as unknown as [Stripe.PaymentIntentCreateParams];
    expect(params).toMatchObject({ customer: 'cus_known', setup_future_usage: 'off_session' });
  });
});

describe('StripePaymentProvider.chargeSavedMethod', () => {
  it('refuses to charge without a saved card', async () => {
    const { provider } = providerWith();
    await expect(
      provider.chargeSavedMethod({ subscriptionId: 'sub_1', frequency: 'monthly', method: 'card' }, order),
    ).rejects.toThrow(/No saved card/);
  });

  it('charges the saved card off-session and leaves confirmation to the webhook', async () => {
    const { provider, paymentIntentsCreate } = providerWith({
      create: async () => ({ id: 'pi_2', client_secret: null, status: 'succeeded' }),
    });
    const result = await provider.chargeSavedMethod(
      { subscriptionId: 'sub_1', frequency: 'monthly', method: 'card', savedMethodToken: 'pm_1' },
      { ...order, customer: { ...order.customer, providerCustomerId: 'cus_1' } },
    );
    const [params] = paymentIntentsCreate.mock.calls[0] as unknown as [Stripe.PaymentIntentCreateParams];
    expect(params).toMatchObject({ payment_method: 'pm_1', customer: 'cus_1', off_session: true, confirm: true });
    expect(result).toMatchObject({ status: 'PENDING', reference: 'pi_2' });
  });
});

describe('StripePaymentProvider.handleWebhook', () => {
  it('turns a signed payment_intent.succeeded into a confirmation and keeps the saved card', async () => {
    const { provider } = providerWith();
    const { body, header } = signed('payment_intent.succeeded', {
      id: 'pi_1',
      object: 'payment_intent',
      amount: 8455,
      currency: 'aud',
      payment_method: 'pm_1',
      setup_future_usage: 'off_session',
    });
    await expect(provider.handleWebhook(body, header)).resolves.toMatchObject({
      reference: 'pi_1',
      status: 'SUCCEEDED',
      savedMethodToken: 'pm_1',
    });
  });

  it('does not keep the card for one-off payments', async () => {
    const { provider } = providerWith();
    const { body, header } = signed('payment_intent.succeeded', {
      id: 'pi_1',
      object: 'payment_intent',
      payment_method: 'pm_1',
      setup_future_usage: null,
    });
    const result = await provider.handleWebhook(body, header);
    expect(result).not.toBe(IGNORED_EVENT);
    expect((result as { savedMethodToken?: string }).savedMethodToken).toBeUndefined();
  });

  it('reports failed payments with the bank’s reason', async () => {
    const { provider } = providerWith();
    const { body, header } = signed('payment_intent.payment_failed', {
      id: 'pi_1',
      object: 'payment_intent',
      last_payment_error: { code: 'card_declined', message: 'Your card was declined.' },
    });
    await expect(provider.handleWebhook(body, header)).resolves.toMatchObject({
      reference: 'pi_1',
      status: 'FAILED',
      raw: { code: 'card_declined' },
    });
  });

  it('ignores events we do not act on', async () => {
    const { provider } = providerWith();
    const { body, header } = signed('charge.updated', { id: 'ch_1', object: 'charge' });
    await expect(provider.handleWebhook(body, header)).resolves.toBe(IGNORED_EVENT);
  });

  it('rejects unsigned or tampered webhooks', async () => {
    const { provider } = providerWith();
    const { body, header } = signed('payment_intent.succeeded', { id: 'pi_1', object: 'payment_intent' });
    const tampered = Buffer.from(body.toString().replace('pi_1', 'pi_9'));
    await expect(provider.handleWebhook(tampered, header)).rejects.toThrow(/Invalid Stripe signature/);
    await expect(provider.handleWebhook(body, undefined)).rejects.toThrow(/Missing Stripe signature/);
  });
});

describe('StripePaymentProvider refunds, cancels and card updates', () => {
  function withStripe(over: Record<string, unknown>) {
    const client = { webhooks: realStripe.webhooks, ...over } as unknown as Stripe;
    return new StripePaymentProvider({ secretKey: 'sk_test_not_used', webhookSecret: WEBHOOK_SECRET }, client);
  }

  it('refunds part of a payment with an idempotency key', async () => {
    const create = vi.fn<StripeCall>(async () => ({ id: 're_1', status: 'succeeded' }));
    const result = await withStripe({ refunds: { create } }).refund('pi_1', 1800, 'refund-key');
    expect(create).toHaveBeenCalledWith({ payment_intent: 'pi_1', amount: 1800, reason: 'requested_by_customer' }, { idempotencyKey: 'refund-key' });
    expect(result).toEqual({ refundId: 're_1', status: 'succeeded' });
  });

  it('cancels an unpaid PaymentIntent, but never one that has been paid', async () => {
    const cancel = vi.fn<StripeCall>(async () => ({}));
    const unpaid = withStripe({ paymentIntents: { retrieve: async () => ({ status: 'requires_payment_method' }), cancel } });
    await expect(unpaid.cancelPayment('pi_1')).resolves.toBe('cancelled');
    expect(cancel).toHaveBeenCalledOnce();

    const paid = withStripe({ paymentIntents: { retrieve: async () => ({ status: 'succeeded' }), cancel } });
    await expect(paid.cancelPayment('pi_2')).resolves.toBe('already-paid');
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('saves a new card only when the setup belongs to this customer and succeeded', async () => {
    const mine = withStripe({ setupIntents: { retrieve: async () => ({ customer: 'cus_1', status: 'succeeded', payment_method: 'pm_9' }) } });
    await expect(mine.finishCardSetup('seti_1', 'cus_1')).resolves.toBe('pm_9');
    await expect(mine.finishCardSetup('seti_1', 'cus_other')).rejects.toThrow(/someone else/);
    const notDone = withStripe({ setupIntents: { retrieve: async () => ({ customer: 'cus_1', status: 'requires_action', payment_method: null }) } });
    await expect(notDone.finishCardSetup('seti_1', 'cus_1')).rejects.toThrow(/not saved/);
  });

  it('turns charge.refunded into the total refunded so far', async () => {
    const { provider } = providerWith();
    const { body, header } = signed('charge.refunded', { id: 'ch_1', object: 'charge', payment_intent: 'pi_1', amount: 8455, amount_refunded: 1800 });
    await expect(provider.handleWebhook(body, header)).resolves.toMatchObject({ reference: 'pi_1', status: 'REFUNDED', refundedAmount: 1800 });
  });
});
