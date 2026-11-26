import {
  PAYMENT_LABEL,
  deliveryZones,
  nextChargeDate,
  priceCart,
  products,
  toIsoDate,
  type CheckoutRequest,
  type InquiryConfirmation,
  type InquiryRequest,
  type OrderConfirmation,
  type PaymentMethod,
} from '@boldstone/shared';

/**
 * Demo-mode order handling, used only when API_URL is not configured.
 * Mirrors the API's rules (server-side pricing, stock check) so the site can be
 * tested end-to-end before the backend is deployed. Nothing is stored.
 */

export class CheckoutError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

function stamp(prefix: string) {
  const now = new Date();
  const yymm = `${String(now.getUTCFullYear()).slice(2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const n = String(Math.floor(Math.random() * 9000) + 1000);
  return `${prefix}-${yymm}-${n}`;
}

export function nextStepFor(payment: PaymentMethod, phone: string): string {
  switch (payment) {
    case 'mtn-momo':
    case 'airtel-money':
      return `We’ll send a ${PAYMENT_LABEL[payment]} payment request to ${phone}. Approve it with your PIN and we’ll start roasting.`;
    case 'card':
      return 'Card payments are being connected. Our team will call you to complete payment.';
    case 'cash-on-delivery':
      return 'Pay in cash or mobile money when your coffee arrives. We’ll call before delivery.';
  }
}

export function validateCheckout(body: CheckoutRequest) {
  if (!body?.lines?.length) throw new CheckoutError('Your bag is empty.');
  if (!body.customer?.fullName?.trim()) throw new CheckoutError('Please enter your name.');
  if (!/^\S+@\S+\.\S+$/.test(body.customer?.email ?? '')) throw new CheckoutError('Please enter a valid email address.');
  if ((body.customer?.phone ?? '').replace(/\D/g, '').length < 9) throw new CheckoutError('Please enter a valid phone number.');
  if (!deliveryZones.some((z) => z.id === body.delivery?.zone)) throw new CheckoutError('Please choose a delivery option.');
  if (body.delivery.zone !== 'pickup' && !body.delivery.district?.trim()) throw new CheckoutError('Please enter your district or town.');
}

export function demoCheckout(body: CheckoutRequest): OrderConfirmation {
  validateCheckout(body);
  for (const line of body.lines) {
    const product = products.find((p) => p.slug === line.productSlug);
    const variant = product?.variants.find((v) => v.sku === line.sku);
    if (!product || !variant) throw new CheckoutError('One of the coffees in your bag is no longer available.', 409);
    if (line.quantity > variant.stock) {
      throw new CheckoutError(`Only ${variant.stock} left of ${product.name} (${variant.weightGrams} g).`, 409);
    }
  }
  const totals = priceCart(body.lines, products, body.delivery.zone);
  const sub = body.lines.find((l) => l.purchase === 'subscription');
  return {
    orderNumber: stamp('BS'),
    status: 'awaiting-payment',
    subtotal: totals.subtotal,
    deliveryFee: totals.deliveryFee,
    discount: totals.discount,
    total: totals.total,
    payment: body.payment,
    nextStep: nextStepFor(body.payment, body.customer.phone),
    subscription: sub?.frequency
      ? { frequency: sub.frequency, nextChargeOn: toIsoDate(nextChargeDate(new Date(), sub.frequency)) }
      : undefined,
  };
}

export function demoInquiry(body: InquiryRequest): InquiryConfirmation {
  if (!body?.company?.trim() || !body.contactName?.trim()) throw new CheckoutError('Please tell us your name and company.');
  if (!/^\S+@\S+\.\S+$/.test(body.email ?? '')) throw new CheckoutError('Please enter a valid email address.');
  if (!body.country?.trim()) throw new CheckoutError('Please tell us which country you’re in.');
  if (body.type === 'wholesale' && (!body.phone?.trim() || !body.businessType)) {
    throw new CheckoutError('Please add a phone number and tell us what kind of business you run.');
  }
  return {
    reference: stamp('INQ'),
    receivedAt: new Date().toISOString(),
    nextStep:
      body.type === 'wholesale'
        ? 'We’ll call you within 2 working days to set up your wholesale account and prices.'
        : body.type === 'sample'
          ? 'Our coffee team will confirm the samples and courier details within 2 working days.'
          : 'Our coffee team will reply with pricing and availability within 2 working days.',
  };
}
