import { describe, expect, it } from 'vitest';
import { type CartLine, cartLineKey, priceCart, products } from '@boldstone/shared';
import { describeShortfall, findShortfalls, normaliseLines, quantitiesBySku, validateLines } from './checkout.rules.js';

const line = (over: Partial<CartLine>): CartLine => {
  const l: CartLine = {
    key: '',
    productSlug: 'legacy-coffee-estate',
    sku: 'BS-KYE-500',
    grind: 'ground',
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
    expect(normaliseLines([line({ grind: 'ground' }), line({ grind: 'whole-bean' })])).toHaveLength(2);
  });
});

describe('stock rules', () => {
  it('adds up the same SKU across grinds before checking stock', () => {
    const lines = [line({ grind: 'ground', quantity: 2 }), line({ grind: 'whole-bean', quantity: 2 })];
    expect(quantitiesBySku(lines).get('BS-KYE-500')).toBe(4);
    const short = findShortfalls(lines, products, stock({ 'BS-KYE-500': 3 }));
    expect(short).toEqual([
      { sku: 'BS-KYE-500', productName: 'Legacy Coffee Estate', weightGrams: 500, requested: 4, available: 3 },
    ]);
    expect(describeShortfall(short[0])).toBe('Only 3 × Legacy Coffee Estate 500 g left (you asked for 4).');
  });

  it('allows exactly the available stock', () => {
    expect(findShortfalls([line({ quantity: 3 })], products, stock({ 'BS-KYE-500': 3 }))).toEqual([]);
  });

  it('describes sold-out items', () => {
    const [s] = findShortfalls(
      [line({ productSlug: 'rwenzori-natural', sku: 'BS-RWZ-1000', grind: 'ground' })],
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
        line({ quantity: 2, purchase: 'subscription', frequency: 'monthly' }), // 2 × $32.00, −10%
        line({ productSlug: 'tooro-house-blend', sku: 'BS-TOR-250', grind: 'whole-bean' }), // $17.00
      ],
      products,
      'australia',
    );
    expect(totals.subtotal).toEqual({ amount: 8100, currency: 'AUD' });
    expect(totals.discount.amount).toBe(640);
    expect(totals.deliveryFee).toEqual({ amount: 995, currency: 'AUD' });
    expect(totals.total).toEqual({ amount: 8455, currency: 'AUD' });
    expect(totals.freeDeliveryRemaining.amount).toBe(10000 - 7460);
  });

  it('gives free delivery from $100, counted after the subscription discount', () => {
    const big = [line({ sku: 'BS-KYE-1000', quantity: 2 })]; // $116.00
    expect(priceCart(big, products, 'australia').deliveryFee.amount).toBe(0);
    const small = [line({ sku: 'BS-KYE-1000' })]; // $58.00
    expect(priceCart(small, products, 'australia').deliveryFee.amount).toBe(995);
    // 2 × $58 = $116, −10% = $104.40: still free
    const sub = [line({ sku: 'BS-KYE-1000', quantity: 2, purchase: 'subscription', frequency: 'monthly' })];
    expect(priceCart(sub, products, 'australia').deliveryFee.amount).toBe(0);
  });

  it('ignores lines whose SKU no longer exists', () => {
    expect(priceCart([line({ sku: 'GONE' })], products, 'australia').total).toEqual({ amount: 0, currency: 'AUD' });
  });
});
