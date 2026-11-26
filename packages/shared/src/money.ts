import type { Currency, Money } from './types';

const MINOR_UNITS: Record<Currency, number> = { UGX: 0, USD: 2 };

export function money(amount: number, currency: Currency = 'UGX'): Money {
  return { amount: Math.round(amount), currency };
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

export function sumMoney(items: Money[], currency: Currency = 'UGX'): Money {
  return items.reduce((acc, m) => addMoney(acc, m), money(0, currency));
}

/** "UGX 28,000" / "USD 6.40" — how prices are written in Uganda (with a non-breaking space). */
export function formatMoney(m: Money, opts: { compact?: boolean } = {}): string {
  const digits = MINOR_UNITS[m.currency];
  const major = m.amount / 10 ** digits;
  if (opts.compact && m.currency === 'UGX' && major >= 1000) {
    const k = major / 1000;
    return `UGX\u00A0${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  const n = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(major);
  return `${m.currency}\u00A0${n}`; // non-breaking: never split 'UGX' from the amount
}

function assertSameCurrency(a: Money, b: Money) {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
}
