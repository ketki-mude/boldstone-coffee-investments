import { FREE_DELIVERY_THRESHOLD, deliveryZones } from './fixtures/company';
import { money, multiplyMoney, percentOf, sumMoney } from './money';
import type { CartLine, DeliveryZoneId, Money, Product, ProductVariant } from './types';

export interface PricedLine {
  line: CartLine;
  product: Product;
  variant: ProductVariant;
  unitPrice: Money;
  lineTotal: Money;
  discount: Money;
}

export interface CartTotals {
  lines: PricedLine[];
  subtotal: Money;
  discount: Money;
  deliveryFee: Money;
  total: Money;
  freeDeliveryRemaining: Money;
}

export function findVariant(products: Product[], sku: string): { product: Product; variant: ProductVariant } | null {
  for (const product of products) {
    const variant = product.variants.find((v) => v.sku === sku);
    if (variant) return { product, variant };
  }
  return null;
}

/**
 * Prices a cart. Used for display in the web app and as the authoritative
 * calculation in the API (the API never trusts prices sent by the browser).
 */
export function priceCart(lines: CartLine[], products: Product[], zoneId?: DeliveryZoneId): CartTotals {
  const currency = FREE_DELIVERY_THRESHOLD.currency;
  const zero = money(0, currency);
  const priced: PricedLine[] = [];
  for (const line of lines) {
    const found = findVariant(products, line.sku);
    if (!found) continue;
    const lineTotal = multiplyMoney(found.variant.price, line.quantity);
    const discount =
      line.purchase === 'subscription' ? percentOf(lineTotal, found.product.subscriptionDiscountPct) : zero;
    priced.push({ line, ...found, unitPrice: found.variant.price, lineTotal, discount });
  }

  const subtotal = sumMoney(priced.map((p) => p.lineTotal), currency);
  const discount = sumMoney(priced.map((p) => p.discount), currency);
  const afterDiscount = subtotal.amount - discount.amount;

  const zone = deliveryZones.find((z) => z.id === zoneId);
  const qualifiesFree = afterDiscount >= FREE_DELIVERY_THRESHOLD.amount;
  const deliveryFee = !zone || priced.length === 0 || qualifiesFree ? zero : zone.fee;

  return {
    lines: priced,
    subtotal,
    discount,
    deliveryFee,
    total: money(afterDiscount + deliveryFee.amount, currency),
    freeDeliveryRemaining: money(Math.max(0, FREE_DELIVERY_THRESHOLD.amount - afterDiscount), currency),
  };
}

export function cartLineKey(line: Pick<CartLine, 'sku' | 'grind' | 'purchase' | 'frequency'>): string {
  return [line.sku, line.grind, line.purchase, line.frequency ?? ''].join('|');
}
