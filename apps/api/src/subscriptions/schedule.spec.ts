import { describe, expect, it } from 'vitest';
import { nextChargeDate, toIsoDate } from '@boldstone/shared';
import { actionFor, advanceChargeDate, chargeDayOf, lookaheadDate, type SchedulableSubscription } from './schedule.js';

const sub = (over: Partial<SchedulableSubscription> = {}): SchedulableSubscription => ({
  status: 'ACTIVE',
  nextChargeOn: '2026-12-29',
  reminded: false,
  processed: false,
  ...over,
});

describe('chargeDayOf — two days before the end of the month', () => {
  it.each([
    [2026, 11, '2026-11-28'],
    [2026, 12, '2026-12-29'],
    [2027, 2, '2027-02-26'],
    [2028, 2, '2028-02-27'], // leap year
    [2027, 4, '2027-04-28'],
  ])('%i-%i → %s', (y, m, expected) => {
    expect(chargeDayOf(y, m)).toBe(expected);
  });
});

describe('advanceChargeDate', () => {
  it('monthly moves to next month’s charge day, across the year boundary', () => {
    expect(advanceChargeDate('2026-12-29', 'monthly')).toBe('2027-01-29');
    expect(advanceChargeDate('2027-01-29', 'monthly')).toBe('2027-02-26');
    expect(advanceChargeDate('2027-02-26', 'monthly')).toBe('2027-03-29');
  });

  it('every 2 months skips a month', () => {
    expect(advanceChargeDate('2026-11-28', 'every-2-months')).toBe('2027-01-29');
  });

  it('every 2 weeks adds 14 days', () => {
    expect(advanceChargeDate('2026-12-20', 'every-2-weeks')).toBe('2027-01-03');
  });

  it('agrees with the shared nextChargeDate used at checkout', () => {
    const atCheckout = toIsoDate(nextChargeDate(new Date('2026-11-25T09:00:00Z'), 'monthly'));
    expect(atCheckout).toBe('2026-12-29');
    expect(atCheckout).toBe(chargeDayOf(2026, 12));
  });
});

describe('actionFor — what the daily job does for one subscription', () => {
  it('does nothing more than 3 days before the charge', () => {
    expect(actionFor(sub(), '2026-12-25')).toBe('none');
  });

  it('sends the reminder 3 days before', () => {
    expect(actionFor(sub(), '2026-12-26')).toBe('remind');
  });

  it('still reminds if the job missed a day', () => {
    expect(actionFor(sub(), '2026-12-28')).toBe('remind');
  });

  it('never reminds twice', () => {
    expect(actionFor(sub({ reminded: true }), '2026-12-27')).toBe('none');
  });

  it('charges on the charge day, even if already reminded', () => {
    expect(actionFor(sub({ reminded: true }), '2026-12-29')).toBe('charge');
  });

  it('catches up an overdue charge', () => {
    expect(actionFor(sub(), '2026-12-31')).toBe('charge');
  });

  it('never charges the same cycle twice', () => {
    expect(actionFor(sub({ processed: true }), '2026-12-29')).toBe('none');
  });

  it('ignores paused and cancelled subscriptions', () => {
    expect(actionFor(sub({ status: 'PAUSED' }), '2026-12-29')).toBe('none');
    expect(actionFor(sub({ status: 'CANCELLED' }), '2026-12-26')).toBe('none');
  });
});

describe('lookaheadDate', () => {
  it('covers the reminder window', () => {
    expect(lookaheadDate('2026-12-26')).toBe('2026-12-29');
  });
});
