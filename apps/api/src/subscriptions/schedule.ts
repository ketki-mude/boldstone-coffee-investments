import type { SubscriptionFrequency } from '@boldstone/shared';
import { addDaysIso, daysInMonth, diffDaysIso } from '../common/dates.js';

/**
 * Pure scheduling rules for subscription renewals (no DB, no clock).
 *
 * Brief: "charge them two days before the end of the month". The customer gets a reminder
 * 3 days before the charge (so they can skip, pause or change), then the charge runs on the day.
 * The daily job is safe to re-run: it never reminds or charges the same cycle twice, and it
 * catches up on a missed day by charging any cycle whose date has already passed.
 */

export const DAYS_BEFORE_MONTH_END = 2;
export const REMINDER_DAYS_BEFORE_CHARGE = 3;

export type DailyAction = 'remind' | 'charge' | 'none';

export interface SchedulableSubscription {
  status: 'ACTIVE' | 'PAUSED' | 'CANCELLED';
  /** ISO date of the next charge. */
  nextChargeOn: string;
  /** A reminder for this charge date was already sent. */
  reminded: boolean;
  /** This charge date was already processed (charged, failed or skipped). */
  processed: boolean;
}

export function actionFor(sub: SchedulableSubscription, today: string): DailyAction {
  if (sub.status !== 'ACTIVE' || sub.processed) return 'none';
  const daysUntil = diffDaysIso(today, sub.nextChargeOn);
  if (daysUntil <= 0) return 'charge';
  if (daysUntil <= REMINDER_DAYS_BEFORE_CHARGE && !sub.reminded) return 'remind';
  return 'none';
}

/** Charge day of a month: last day minus 2 (28 Nov, 29 Dec, 26 Feb in a non-leap year). */
export function chargeDayOf(year: number, month: number): string {
  const day = daysInMonth(year, month) - DAYS_BEFORE_MONTH_END;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The charge date after `chargeOn`, for the given frequency. */
export function advanceChargeDate(chargeOn: string, frequency: SubscriptionFrequency): string {
  if (frequency === 'every-2-weeks') return addDaysIso(chargeOn, 14);
  const step = frequency === 'every-2-months' ? 2 : 1;
  const year = Number(chargeOn.slice(0, 4));
  const month = Number(chargeOn.slice(5, 7));
  const idx = year * 12 + (month - 1) + step;
  return chargeDayOf(Math.floor(idx / 12), (idx % 12) + 1);
}

/** Last date (inclusive) the daily job needs to look at: anything charging within the reminder window. */
export function lookaheadDate(today: string): string {
  return addDaysIso(today, REMINDER_DAYS_BEFORE_CHARGE);
}
