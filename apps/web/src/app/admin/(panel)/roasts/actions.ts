'use server';

import { refresh } from 'next/cache';
import type { RoastView } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

/** Record a roast: a bag code per size for the labels, and (optionally) the bags packed from it go into stock. */
export async function recordRoast(_prev: ActionResult | null, form: FormData): Promise<ActionResult<RoastView>> {
  const productId = String(form.get('productId') ?? '');
  const lotCode = String(form.get('lotCode') ?? '');
  const roastedOn = String(form.get('roastedOn') ?? '');
  const bestBefore = String(form.get('bestBefore') ?? '');
  const greenKg = Number(String(form.get('greenKg') ?? '').replace(',', '.'));
  const roastedRaw = String(form.get('roastedKg') ?? '').trim().replace(',', '.');
  const notes = String(form.get('notes') ?? '').trim();
  // "bags_250" = 20 → { 250: 20 }; empty boxes are left out.
  const bags: Record<string, number> = {};
  for (const [key, value] of form.entries()) {
    const m = /^bags_(\d+)$/.exec(key);
    const v = String(value).trim();
    if (!m || v === '') continue;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) return { ok: false, message: 'Bags packed must be a whole number, or left empty.' };
    if (n > 0) bags[m[1]] = n;
  }

  if (!productId) return { ok: false, message: 'Pick the coffee you roasted.' };
  if (!lotCode) return { ok: false, message: 'Pick the green lot you roasted (under More details).' };
  if (!bestBefore) return { ok: false, message: 'Set a best-before date (under More details).' };
  if (!Number.isFinite(greenKg) || greenKg <= 0) return { ok: false, message: 'Enter the green coffee weight in kg.' };
  const roastedKg = roastedRaw ? Number(roastedRaw) : undefined;
  if (roastedKg !== undefined && (!Number.isFinite(roastedKg) || roastedKg <= 0)) {
    return { ok: false, message: 'Roasted weight must be a number of kg, or left empty.' };
  }

  const res = await staffSend<RoastView>('POST', '/admin/roasts', {
    productId,
    lotCode,
    roastedOn,
    bestBefore,
    greenKg,
    ...(roastedKg !== undefined ? { roastedKg } : {}),
    notes,
    bags,
  });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  const added = Object.values(bags).reduce((n, b) => n + b, 0);
  return {
    ok: true,
    message: `Roast recorded.${added > 0 ? ` ${added} bag${added === 1 ? '' : 's'} added to stock.` : ''} Print the labels next.`,
    data: res.data,
  };
}
