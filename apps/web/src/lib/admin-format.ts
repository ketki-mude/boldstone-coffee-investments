import { GRIND_LABEL, type Grind } from '@boldstone/shared';

/** Admin times are shown in Melbourne time: that's where orders are packed and Stripe pays out. */
const TZ = 'Australia/Melbourne';

const dateTime = new Intl.DateTimeFormat('en-AU', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});
const dateOnly = new Intl.DateTimeFormat('en-AU', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

export function fmtDateTime(iso?: string): string {
  return iso ? dateTime.format(new Date(iso)) : '';
}

export function fmtDate(iso?: string): string {
  if (!iso) return '';
  // Plain dates ("2026-12-29") are calendar days, not moments.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00+10:00`) : new Date(iso);
  return dateOnly.format(d);
}

/** Today in Melbourne as "YYYY-MM-DD", for date inputs. */
export function todayIso(): string {
  return isoDay.format(new Date());
}

export function addMonthsIso(iso: string, months: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function sizeLabel(grams: number): string {
  return grams >= 1000 ? `${grams / 1000} kg` : `${grams} g`;
}

export function grindLabel(grind: Grind): string {
  return GRIND_LABEL[grind] ?? grind;
}

/** "$12.50" → 1250 (cents). Returns NaN for nonsense. */
export function dollarsToCents(value: FormDataEntryValue | null): number {
  const n = Number(String(value ?? '').replace(/[$,\s]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}
