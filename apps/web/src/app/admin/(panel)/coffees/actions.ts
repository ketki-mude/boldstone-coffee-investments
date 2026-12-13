'use server';

import { refresh, revalidatePath } from 'next/cache';
import type { ProductInput } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

/** Add (id = null) or edit a coffee. The shop's cached data is refreshed so changes show straight away. */
export async function saveCoffee(id: string | null, input: ProductInput): Promise<ActionResult<{ id: string }>> {
  const res = id
    ? await staffSend('PUT', `/admin/coffees/${encodeURIComponent(id)}`, input)
    : await staffSend<{ id: string; slug: string }>('POST', '/admin/coffees', input);
  if (!res.ok) return { ok: false, message: res.message };
  revalidatePath('/', 'layout');
  refresh();
  const savedId = id ?? (res.data as { id: string }).id;
  return { ok: true, message: id ? 'Saved. The shop shows the change within a minute.' : 'Coffee added.', data: { id: savedId } };
}

/** Stock in (bags packed and ready) or an adjustment with a reason (damaged, recount, return). */
export async function changeStock(
  variantId: string,
  kind: 'in' | 'adjust',
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const quantity = Math.round(Number(form.get('quantity')));
  const note = String(form.get('note') ?? '').trim();
  if (!Number.isFinite(quantity) || quantity === 0) return { ok: false, message: 'Enter a whole number of bags.' };
  const res = await staffSend('POST', `/admin/stock/${encodeURIComponent(variantId)}`, { kind, quantity, note });
  if (!res.ok) return { ok: false, message: res.message };
  revalidatePath('/', 'layout');
  refresh();
  const n = Math.abs(quantity);
  return {
    ok: true,
    message: kind === 'in' ? `${n} bag${n === 1 ? '' : 's'} added.` : `Stock ${quantity > 0 ? 'increased' : 'reduced'} by ${n}.`,
  };
}

/** "Fix count": staff type how many bags are really on the shelf; the difference is recorded with the reason. */
export async function fixCount(variantId: string, current: number, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const counted = Number(form.get('counted'));
  const reason = String(form.get('reason') ?? 'Recount').trim() || 'Recount';
  if (!Number.isInteger(counted) || counted < 0) return { ok: false, message: 'Enter how many bags are on the shelf (0 or more).' };
  const delta = counted - current;
  if (delta === 0) return { ok: true, message: `That matches what we had: ${counted} bags. Nothing changed.` };
  const res = await staffSend('POST', `/admin/stock/${encodeURIComponent(variantId)}`, {
    kind: 'adjust',
    quantity: delta,
    note: `${reason} (counted ${counted}, was ${current})`,
  });
  if (!res.ok) return { ok: false, message: res.message };
  revalidatePath('/', 'layout');
  refresh();
  return { ok: true, message: `Count fixed: ${counted} bags (${delta > 0 ? '+' : ''}${delta}).` };
}
