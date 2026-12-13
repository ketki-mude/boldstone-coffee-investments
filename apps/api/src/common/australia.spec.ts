import { describe, expect, it } from 'vitest';
import { dollars, formatMoney, isAustralianPhone, isAustralianPostcode, isValidAbn, money } from '@boldstone/shared';

describe('money in Australian dollars', () => {
  it('stores cents and prints dollars', () => {
    expect(dollars(9.95)).toEqual({ amount: 995, currency: 'AUD' });
    expect(formatMoney(dollars(9.95))).toBe('$9.95');
    expect(formatMoney(dollars(1250))).toBe('$1,250.00');
    expect(formatMoney(dollars(100), { compact: true })).toBe('$100');
    expect(formatMoney(dollars(99.5), { compact: true })).toBe('$99.50');
  });

  it('labels green-coffee prices in US dollars', () => {
    expect(formatMoney(money(610, 'USD'))).toBe('US$6.10');
  });
});

describe('Australian checks', () => {
  it('accepts Australian mobile and landline numbers', () => {
    for (const ok of ['0412 345 678', '+61 412 345 678', '(03) 9123 4567', '0412345678', '+61412345678']) {
      expect(isAustralianPhone(ok), ok).toBe(true);
    }
    for (const bad of ['+256 772 000 000', '12345', '0112 345 678']) {
      expect(isAustralianPhone(bad), bad).toBe(false);
    }
  });

  it('checks postcodes and ABNs', () => {
    expect(isAustralianPostcode('3065')).toBe(true);
    expect(isAustralianPostcode('306')).toBe(false);
    expect(isValidAbn('51 824 753 556')).toBe(true);
    expect(isValidAbn('51 824 753 557')).toBe(false);
    expect(isValidAbn('1000123456')).toBe(false);
  });
});
