import { describe, expect, it } from 'vitest';
import { type CartLine, cartLineKey, priceCart, products } from '@boldstone/shared';
import { describeShortfall, findShortfalls, normaliseLines, quantitiesBySku, validateLines } from './checkout.rules.js';

const line = (over: Partial<CartLine>): CartLine => {
  const l: CartLine = {
    key: '',
    productSlug: 'kyenjojo-estate',
    sku: 'BS-KYE-500',
    grind: 'espresso',
    quantity: 1,
    purchase: 'one-time',
    ...over,
  };
  l.key = cartLineKey(l);
  return l;
};

const stock = (entries: Record<string, number>) => new Map(Object.entries(entries));

describe('validateLines', () => {
  it('accepts a valid cart', () => {
    expect(validateLines([line({})], products)).toEqual([]);
  });

  it('rejects unknown SKUs', () => {
    expect(validateLines([line({ sku: 'BS-NOPE-250' })], products)[0]).toMatch(/not on sale/);
  });

  it('rejects a SKU sent with the wrong product', () => {
    expect(validateLines([line({ productSlug: 'fort-portal-dark' })], products)[0]).toMatch(/does not belong/);
  });

  it('requires a frequency for subscriptions', () => {
    expect(validateLines([line({ purchase: 'subscription' })], products)[0]).toMatch(/how often/);
  });
});

describe('normaliseLines', () => {
  it('merges duplicate lines and drops a stray frequency on one-time lines', () => {
    const merged = normaliseLines([
      line({ quantity: 1, frequency: 'monthly' }),
      line({ quantity: 2 }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(3);
    expect(merged[0].frequency).toBeUndefined();
  });

  it('keeps different grinds of the same SKU as separate lines', () => {
    expect(normaliseLines([line({ grind: 'espresso' }), line({ grind: 'filter' })])).toHaveLength(2);
  });
});

describe('stock rules', () => {
  it('adds up the same SKU across grinds before checking stock', () => {
    const lines = [line({ grind: 'espresso', quantity: 2 }), line({ grind: 'filter', quantity: 2 })];
    expect(quantitiesBySku(lines).get('BS-KYE-500')).toBe(4);
    const short = findShortfalls(lines, products, stock({ 'BS-KYE-500': 3 }));
    expect(short).toEqual([
      { sku: 'BS-KYE-500', productName: 'Kyenjojo Estate', weightGrams: 500, requested: 4, available: 3 },
    ]);
    expect(describeShortfall(short[0])).toBe('Only 3 × Kyenjojo Estate 500 g left (you asked for 4).');
  });

  it('allows exactly the available stock', () => {
    expect(findShortfalls([line({ quantity: 3 })], products, stock({ 'BS-KYE-500': 3 }))).toEqual([]);
  });

  it('describes sold-out items', () => {
    const [s] = findShortfalls(
      [line({ productSlug: 'rwenzori-natural', sku: 'BS-RWZ-1000', grind: 'filter' })],
      products,
      stock({ 'BS-RWZ-1000': 0 }),
    );
    expect(describeShortfall(s)).toBe('Rwenzori Natural 1 kg is sold out right now.');
  });
});

describe('server-side pricing (shared priceCart)', () => {
  it('applies the subscription discount only to subscription lines, plus the delivery fee', () => {
    const totals = priceCart(
      [
        line({ quantity: 2, purchase: 'subscription', frequency: 'monthly' }), // 2 × 24,000, −10%
        line({ productSlug: 'tooro-house-blend', sku: 'BS-TOR-250', grind: 'whole-bean' }), // 12,000
      ],
      products,
      'kampala',
    );
    expect(totals.subtotal.amount).toBe(60000);
    expect(totals.discount.amount).toBe(4800);
    expect(totals.deliveryFee.amount).toBe(10000);
    expect(totals.total).toEqual({ amount: 65200, currency: 'UGX' });
  });

  it('gives free delivery from UGX 150,000, except upcountry', () => {
    const big = [line({ sku: 'BS-KYE-1000', quantity: 4 })]; // 176,000
    expect(priceCart(big, products, 'kampala').deliveryFee.amount).toBe(0);
    expect(priceCart(big, products, 'upcountry').deliveryFee.amount).toBe(15000);
  });

  it('ignores lines whose SKU no longer exists', () => {
    expect(priceCart([line({ sku: 'GONE' })], products, 'pickup').total.amount).toBe(0);
  });
});
