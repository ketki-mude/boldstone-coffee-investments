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
  return { ok: true, message: `Moved to ${INQUIRY_STAGE_LABEL[stage]}.` };
}

/** Promise green-coffee bags from a lot to this buyer. */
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
  return { ok: true, message: `${bags} bag${bags === 1 ? '' : 's'} of ${lotCode} allocated.` };
}

export async function cancelAllocation(allocationId: string, _prev: ActionResult | null, _form: FormData): Promise<ActionResult> {
  const res = await staffSend('POST', `/admin/allocations/${encodeURIComponent(allocationId)}/cancel`, {});
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Allocation cancelled. The bags are free again.' };
}
