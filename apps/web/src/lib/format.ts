/** "1,280–1,360 m". Empty when the altitude isn't confirmed yet. */
export function altitude(range?: [number, number]): string {
  if (!range) return '';
  const [min, max] = range;
  const f = (n: number) => n.toLocaleString('en-AU');
  return min === max ? `${f(min)} m` : `${f(min)}–${f(max)} m`;
}

/** "+61 413 008 254" → "tel:+61413008254" */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+0-9]/g, '')}`;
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

/** Tasting notes, or the tagline while the notes are still being written. */
export function tasteLine(p: { tastingNotes: string[]; tagline: string }, sep = ', '): string {
  return p.tastingNotes.length > 0 ? p.tastingNotes.join(sep) : p.tagline;
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const showSampleBadges = process.env.NEXT_PUBLIC_SHOW_SAMPLE_BADGES !== 'false';
