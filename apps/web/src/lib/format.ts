export function altitude([min, max]: [number, number]): string {
  const f = (n: number) => n.toLocaleString('en-US');
  return min === max ? `${f(min)} m` : `${f(min)}–${f(max)} m`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-20" → "20 Nov 2026" (no timezone surprises). */
export function isoDate(iso: string, opts: { year?: boolean } = {}): string {
  const [y, m, d] = iso.split('-').map(Number);
  const base = `${d} ${MONTHS[m - 1]}`;
  return opts.year === false ? base : `${base} ${y}`;
}

export function weight(grams: number): string {
  return grams >= 1000 ? `${grams / 1000} kg` : `${grams} g`;
}

export function joinNatural(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} & ${items[items.length - 1]}`;
}

/** "Rwenzori foothills · Kabarole & Bundibugyo", but just "Kyenjojo" when name and district match. */
export function regionLabel(r?: { name: string; district: string }, sep = ' · '): string {
  if (!r) return '';
  return r.name === r.district ? r.name : `${r.name}${sep}${r.district}`;
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const showSampleBadges = process.env.NEXT_PUBLIC_SHOW_SAMPLE_BADGES !== 'false';
