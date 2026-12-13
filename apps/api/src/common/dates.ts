/**
 * Date-only helpers. Business dates (charge days, roast dates) are calendar dates in
 * Melbourne time (the shop sells in Australia; daylight saving is handled by Intl).
 * They are stored in Postgres as DATE and represented in code as ISO strings "YYYY-MM-DD".
 */

export const BUSINESS_TIME_ZONE = 'Australia/Melbourne';
const DAY_MS = 24 * 60 * 60 * 1000;

const isoDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in Melbourne, e.g. "2026-12-13". */
export function todayLocal(now: Date = new Date()): string {
  return isoDay.format(now);
}

/** "2612" for December 2026 — used in order, inquiry and trace numbers. */
export function yymmLocal(now: Date = new Date()): string {
  const d = todayLocal(now);
  return d.slice(2, 4) + d.slice(5, 7);
}

/** ISO date → JS Date at UTC midnight (what Prisma expects for @db.Date). */
export function isoToDbDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Prisma @db.Date value → ISO date. */
export function dbDateToIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number): string {
  return new Date(isoToDbDate(iso).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function diffDaysIso(from: string, to: string): number {
  return Math.round((isoToDbDate(to).getTime() - isoToDbDate(from).getTime()) / DAY_MS);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
