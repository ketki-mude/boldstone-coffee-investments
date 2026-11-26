/**
 * Date-only helpers. Business dates (charge days, roast dates) are calendar dates in
 * East Africa Time (UTC+3, no daylight saving). They are stored in Postgres as DATE and
 * represented in code as ISO strings "YYYY-MM-DD".
 */

const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date in Kampala, e.g. "2026-11-25". */
export function todayEat(now: Date = new Date()): string {
  return new Date(now.getTime() + EAT_OFFSET_MS).toISOString().slice(0, 10);
}

/** "2611" for November 2026 — used in order and inquiry numbers. */
export function yymmEat(now: Date = new Date()): string {
  const d = todayEat(now);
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
