'use server';

import { refresh } from 'next/cache';
import type { NoteEntity } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

/** Internal note on an order, customer, subscription or enquiry. Only staff see notes. */
export async function addNote(entity: NoteEntity, entityId: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const body = String(form.get('body') ?? '').trim();
  if (!body) return { ok: false, message: 'Write something first.' };
  const res = await staffSend('POST', '/admin/notes', { entity, entityId, body });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Note added.' };
}
