import {
  deliveryZones,
  isAustralianPhone,
  isAustralianPostcode,
  isValidAbn,
  nextChargeDate,
  priceCart,
  products,
  toIsoDate,
  type CheckoutRequest,
  type InquiryConfirmation,
  type InquiryRequest,
  type OrderConfirmation,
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

/** Preview only: no card is charged and nothing is stored. */
export const PREVIEW_NEXT_STEP = 'This is a preview of the shop, so no card was charged and the order was not saved.';

export function validateCheckout(body: CheckoutRequest) {
  if (!body?.lines?.length) throw new CheckoutError('Your bag is empty.');
  if (!body.customer?.fullName?.trim()) throw new CheckoutError('Please enter your name.');
  if (!/^\S+@\S+\.\S+$/.test(body.customer?.email ?? '')) throw new CheckoutError('Please enter a valid email address.');
  if (!isAustralianPhone(body.customer?.phone ?? '')) throw new CheckoutError('Please enter an Australian phone number, e.g. 0412 345 678.');
  if (!deliveryZones.some((z) => z.id === body.delivery?.zone)) throw new CheckoutError('Please choose a delivery option.');
  if (!body.delivery.line1?.trim() || !body.delivery.suburb?.trim()) throw new CheckoutError('Please enter your street address and suburb.');
  if (!isAustralianPostcode(body.delivery.postcode ?? '')) throw new CheckoutError('Please enter a 4-digit postcode.');
  if (body.business?.abn && !isValidAbn(body.business.abn)) throw new CheckoutError('Please check your ABN: it should be 11 digits.');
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
    nextStep: PREVIEW_NEXT_STEP,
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
