'use client';

import { useEffect, useState } from 'react';
import { formatCalendarDate, nextChargeDate, reminderDate, type CalendarDate } from '@boldstone/shared';
import { cn } from '@/lib/format';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Shows the subscription rhythm on a real calendar:
 * reminder → charge (2 days before month end) → delivery at the start of next month.
 */
export function BillingCalendar({ className }: { className?: string }) {
  const [charge, setCharge] = useState<CalendarDate | null>(null);

  useEffect(() => setCharge(nextChargeDate(new Date())), []);

  if (!charge) return <div className={cn('aspect-[4/3.6] rounded-[3px] bg-paper/5', className)} aria-hidden="true" />;

  const reminder = reminderDate(charge);
  const first = new Date(Date.UTC(charge.year, charge.month - 1, 1));
  const days = new Date(Date.UTC(charge.year, charge.month, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday-first
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const nextMonth = MONTH_NAMES[charge.month % 12];

  return (
    <div className={cn('rounded-[3px] border border-paper/15 bg-paper/[0.04] p-5 sm:p-6', className)}>
      <div className="flex items-baseline justify-between">
        <p className="font-display text-xl text-paper">
          {MONTH_NAMES[charge.month - 1]} <span className="text-paper/45">{charge.year}</span>
        </p>
        <p className="eyebrow text-paper/50">Your next box</p>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1 text-center font-mono text-[0.6875rem] text-paper/40">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="pb-2">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          const isCharge = d === charge.day;
          const isReminder = d === reminder.day && reminder.month === charge.month;
          return (
            <span
              key={i}
              className={cn(
                'tabular relative grid aspect-square place-items-center rounded-[2px] text-[0.8125rem]',
                d ? 'text-paper/75' : '',
                isCharge && 'bg-sun font-medium text-forest',
                isReminder && 'ring-1 ring-inset ring-paper/50 text-paper',
              )}
            >
              {d ?? ''}
            </span>
          );
        })}
      </div>
      <ul className="mt-5 space-y-2.5 border-t border-paper/12 pt-4 text-sm text-paper/80">
        <li className="flex items-center gap-3">
          <span className="size-3 shrink-0 rounded-[2px] ring-1 ring-inset ring-paper/60" />
          <span>
            <strong className="font-medium text-paper">{formatCalendarDate(reminder)}</strong> — reminder: skip, change or pause
          </span>
        </li>
        <li className="flex items-center gap-3">
          <span className="size-3 shrink-0 rounded-[2px] bg-sun" />
          <span>
            <strong className="font-medium text-paper">{formatCalendarDate(charge)}</strong> — charged, 2 days before month end
          </span>
        </li>
        <li className="flex items-center gap-3">
          <span className="size-3 shrink-0 rounded-full bg-leaf-2" />
          <span>
            <strong className="font-medium text-paper">1 {nextMonth}</strong> — freshly roasted coffee on its way
          </span>
        </li>
      </ul>
    </div>
  );
}
