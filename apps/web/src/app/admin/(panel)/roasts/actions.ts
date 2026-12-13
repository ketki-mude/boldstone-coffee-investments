'use server';

import { refresh } from 'next/cache';
import type { RoastView } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

/** Record a roast: creates the roast batch and one trace code per bag size. */
export async function recordRoast(_prev: ActionResult | null, form: FormData): Promise<ActionResult<RoastView>> {
  const productId = String(form.get('productId') ?? '');
  const lotCode = String(form.get('lotCode') ?? '');
  const roastedOn = String(form.get('roastedOn') ?? '');
  const bestBefore = String(form.get('bestBefore') ?? '');
  const greenKg = Number(String(form.get('greenKg') ?? '').replace(',', '.'));
  const roastedRaw = String(form.get('roastedKg') ?? '').trim().replace(',', '.');
  const notes = String(form.get('notes') ?? '').trim();

  if (!productId) return { ok: false, message: 'Pick the coffee you roasted.' };
  if (!lotCode) return { ok: false, message: 'Pick the green lot you roasted.' };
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
  });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return {
    ok: true,
    message: `Roast ${res.data.code} recorded. Trace codes: ${res.data.traceCodes.map((t) => t.code).join(', ')}.`,
    data: res.data,
  };
}
