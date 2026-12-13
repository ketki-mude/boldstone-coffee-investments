'use server';

import { refresh } from 'next/cache';
import { INQUIRY_STAGE_LABEL, type InquiryStageId } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

export async function setStage(id: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const stage = text(form, 'stage') as InquiryStageId;
  if (!(stage in INQUIRY_STAGE_LABEL)) return { ok: false, message: 'Pick a stage.' };
  const res = await staffSend('PATCH', `/admin/enquiries/${encodeURIComponent(id)}`, { stage });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: `Marked as ${INQUIRY_STAGE_LABEL[stage].toLowerCase()}.` };
}

/** "Mark as won" (or "Sell more bags"): optionally sells bags from a lot to this buyer, and sets the stage to Won. */
export async function markWon(inquiryId: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const lotCode = text(form, 'lotCode');
  const bagsText = text(form, 'bags');
  const bags = bagsText ? Number(bagsText) : undefined;
  if (lotCode && (bags === undefined || !Number.isInteger(bags) || bags < 1)) return { ok: false, message: 'How many bags did they buy?' };
  if (!lotCode && bags !== undefined) return { ok: false, message: 'Pick the lot the bags come from.' };
  const res = await staffSend('POST', `/admin/enquiries/${encodeURIComponent(inquiryId)}/won`, {
    ...(lotCode ? { lotCode, bags } : {}),
    note: text(form, 'note'),
  });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return {
    ok: true,
    message: lotCode ? `Won. ${bags} bag${bags === 1 ? '' : 's'} of ${lotCode} sold to them and taken off the lot.` : 'Marked as won.',
  };
}

/** Sell green-coffee bags from a lot to a buyer (used on the lot page). */
export async function allocateBags(inquiryId: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const lotCode = text(form, 'lotCode');
  const bags = Number(text(form, 'bags'));
  if (!lotCode) return { ok: false, message: 'Pick a lot.' };
  if (!Number.isInteger(bags) || bags < 1) return { ok: false, message: 'Enter a whole number of bags.' };
  const res = await staffSend('POST', `/admin/lots/${encodeURIComponent(lotCode)}/allocations`, {
    bags,
    buyerName: text(form, 'buyerName'),
    inquiryId,
    note: text(form, 'note'),
  });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: `${bags} bag${bags === 1 ? '' : 's'} of ${lotCode} sold and taken off the lot.` };
}

export async function cancelAllocation(allocationId: string, _prev: ActionResult | null, _form: FormData): Promise<ActionResult> {
  const res = await staffSend('POST', `/admin/allocations/${encodeURIComponent(allocationId)}/cancel`, {});
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Undone. The bags are back on the lot.' };
}
