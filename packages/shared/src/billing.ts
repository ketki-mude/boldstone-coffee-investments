import type { SubscriptionFrequency } from './types';

/**
 * Subscription billing rule from the brief:
 * "charge them two days before the end of the month", then ship at the start of the next month.
 *
 * Dates are handled as calendar dates in East Africa Time (UTC+3, no DST).
 */

const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAYS_BEFORE_MONTH_END = 2;

export interface CalendarDate {
  year: number;
  month: number; // 1–12
  day: number;
}

function toEat(d: Date): CalendarDate {
  const eat = new Date(d.getTime() + EAT_OFFSET_MS);
  return { year: eat.getUTCFullYear(), month: eat.getUTCMonth() + 1, day: eat.getUTCDate() };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function chargeDayOf(year: number, month: number): CalendarDate {
  return { year, month, day: daysInMonth(year, month) - DAYS_BEFORE_MONTH_END };
}

function addMonths(c: CalendarDate, n: number): { year: number; month: number } {
  const idx = c.year * 12 + (c.month - 1) + n;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

export function toIsoDate(c: CalendarDate): string {
  return `${c.year}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`;
}

/**
 * The next charge date for a monthly-cycle subscription that starts now.
 * The first box ships right away (paid at checkout); renewals are charged
 * 2 days before month end. If this month's charge day has passed or is today,
 * the next renewal is next month's charge day.
 */
export function nextChargeDate(now: Date = new Date(), frequency: SubscriptionFrequency = 'monthly'): CalendarDate {
  const today = toEat(now);
  if (frequency === 'every-2-weeks') {
    const next = new Date(Date.UTC(today.year, today.month - 1, today.day + 14));
    return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1, day: next.getUTCDate() };
  }
  const step = frequency === 'every-2-months' ? 2 : 1;
  const thisMonthCharge = chargeDayOf(today.year, today.month);
  // The first box is paid at checkout, so the first renewal is at least `step` cycles away
  // unless we're early enough in the month that this month's charge still makes sense.
  if (step === 1 && today.day < thisMonthCharge.day - 7) {
    return thisMonthCharge;
  }
  const target = addMonths(today, step);
  return chargeDayOf(target.year, target.month);
}

/** Reminder goes out 3 days before the charge (5 days before month end). */
export function reminderDate(charge: CalendarDate): CalendarDate {
  const d = new Date(Date.UTC(charge.year, charge.month - 1, charge.day - 3));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatCalendarDate(c: CalendarDate): string {
  return `${c.day} ${MONTHS[c.month - 1]} ${c.year}`;
}
