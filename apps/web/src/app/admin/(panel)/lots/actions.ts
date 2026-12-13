'use server';

import { refresh, revalidatePath } from 'next/cache';
import type { LotInput } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

/** Add (code = null) or edit a green lot. */
export async function saveLot(code: string | null, input: LotInput): Promise<ActionResult<{ code: string }>> {
  const res = code
    ? await staffSend('PUT', `/admin/lots/${encodeURIComponent(code)}`, input)
    : await staffSend<{ code: string }>('POST', '/admin/lots', input);
  if (!res.ok) return { ok: false, message: res.message };
  revalidatePath('/', 'layout');
  refresh();
  const saved = code ?? (res.data as { code: string }).code;
  return { ok: true, message: code ? 'Saved.' : 'Lot added.', data: { code: saved } };
}

/** Promise bags of a lot to a buyer. */
export async function allocateBags(code: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const bags = Math.round(Number(form.get('bags')));
  const buyerName = String(form.get('buyerName') ?? '').trim();
  const note = String(form.get('note') ?? '').trim();
  if (!Number.isFinite(bags) || bags < 1) return { ok: false, message: 'Enter a whole number of bags.' };
  if (buyerName.length < 2) return { ok: false, message: 'Who are the bags for?' };
  const res = await staffSend('POST', `/admin/lots/${encodeURIComponent(code)}/allocations`, { bags, buyerName, note });
  if (!res.ok) return { ok: false, message: res.message };
  revalidatePath('/', 'layout');
  refresh();
  return { ok: true, message: `${bags} bag${bags === 1 ? '' : 's'} sold to ${buyerName} and taken off the lot.` };
}

/** Give allocated bags back to the lot. */
export async function cancelAllocation(id: string, _prev: ActionResult | null, _form: FormData): Promise<ActionResult> {
  const res = await staffSend('POST', `/admin/allocations/${encodeURIComponent(id)}/cancel`, {});
  if (!res.ok) return { ok: false, message: res.message };
  revalidatePath('/', 'layout');
  refresh();
  return { ok: true, message: 'Undone. The bags are back on the lot.' };
}
