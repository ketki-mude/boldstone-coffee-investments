import type { Currency, Money } from './types';

const MINOR_UNITS: Record<Currency, number> = { AUD: 2, USD: 2, UGX: 0 };

/** How each currency is written on the site. The shop is Australian, so AUD is plain "$". */
const SYMBOL: Record<Currency, string> = { AUD: '$', USD: 'US$', UGX: 'UGX ' };

/** Builds money from minor units (cents for AUD and USD). */
export function money(amount: number, currency: Currency = 'AUD'): Money {
  return { amount: Math.round(amount), currency };
}

/** Builds money from a dollar amount, e.g. dollars(19.5) → 1950 cents. */
export function dollars(major: number, currency: Currency = 'AUD'): Money {
  return money(major * 10 ** MINOR_UNITS[currency], currency);
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return { amount: a.amount + b.amount, currency: a.currency };
}

export function multiplyMoney(m: Money, factor: number): Money {
  return { amount: Math.round(m.amount * factor), currency: m.currency };
}

export function percentOf(m: Money, pct: number): Money {
  return multiplyMoney(m, pct / 100);
}

export function sumMoney(items: Money[], currency: Currency = 'AUD'): Money {
  return items.reduce((acc, m) => addMoney(acc, m), money(0, currency));
}

/**
 * "$12.50", "US$6.40".
 * `compact` drops the cents when they are zero ("$100" instead of "$100.00").
 */
export function formatMoney(m: Money, opts: { compact?: boolean } = {}): string {
  const digits = MINOR_UNITS[m.currency];
  const major = m.amount / 10 ** digits;
  const showDigits = opts.compact && Number.isInteger(major) ? 0 : digits;
  const n = new Intl.NumberFormat('en-AU', {
    minimumFractionDigits: showDigits,
    maximumFractionDigits: showDigits,
  }).format(Math.abs(major));
  return `${major < 0 ? '−' : ''}${SYMBOL[m.currency]}${n}`;
}

function assertSameCurrency(a: Money, b: Money) {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
}
