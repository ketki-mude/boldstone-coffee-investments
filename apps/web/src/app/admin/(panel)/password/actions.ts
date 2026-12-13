'use server';

import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

export async function changePassword(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const current = String(form.get('current') ?? '');
  const next = String(form.get('next') ?? '');
  const repeat = String(form.get('repeat') ?? '');
  if (!current) return { ok: false, message: 'Enter your current password.' };
  if (next.length < 12) return { ok: false, message: 'Use at least 12 characters for the new password.' };
  if (next !== repeat) return { ok: false, message: 'The new passwords don’t match.' };
  if (next === current) return { ok: false, message: 'The new password is the same as the old one.' };
  const res = await staffSend('POST', '/admin/auth/change-password', { current, next });
  if (!res.ok) return { ok: false, message: res.message };
  return { ok: true, message: 'Password changed. Other browsers have been signed out.' };
}
