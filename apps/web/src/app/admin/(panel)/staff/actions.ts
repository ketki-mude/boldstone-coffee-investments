'use server';

import { refresh } from 'next/cache';
import { STAFF_ROLES, type StaffCredentials, type StaffRole } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

function rolesFrom(form: FormData): StaffRole[] {
  return form.getAll('roles').map(String).filter((r): r is StaffRole => (STAFF_ROLES as string[]).includes(r));
}

/** Adds a person. The generated username and password come back once, to pass on privately. */
export async function addStaff(_prev: ActionResult | null, form: FormData): Promise<ActionResult<StaffCredentials>> {
  const name = String(form.get('name') ?? '').trim();
  const username = String(form.get('username') ?? '').trim();
  const roles = rolesFrom(form);
  if (name.length < 2) return { ok: false, message: 'Enter the person’s name.' };
  if (roles.length === 0) return { ok: false, message: 'Tick at least one role.' };
  const res = await staffSend<StaffCredentials>('POST', '/admin/staff', { name, roles, ...(username ? { username } : {}) });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: `${name} added.`, data: res.data };
}

export async function updateRoles(id: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const roles = rolesFrom(form);
  if (roles.length === 0) return { ok: false, message: 'Tick at least one role.' };
  const res = await staffSend('PATCH', `/admin/staff/${encodeURIComponent(id)}`, { roles });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Roles saved.' };
}

export async function setActive(id: string, isActive: boolean, _prev: ActionResult | null, _form: FormData): Promise<ActionResult> {
  const res = await staffSend('PATCH', `/admin/staff/${encodeURIComponent(id)}`, { isActive });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: isActive ? 'Switched back on. They can sign in again.' : 'Switched off and signed out everywhere.' };
}

/** New generated password, shown once. Signs the person out everywhere. */
export async function resetPassword(id: string, _prev: ActionResult | null, _form: FormData): Promise<ActionResult<StaffCredentials>> {
  const res = await staffSend<StaffCredentials>('POST', `/admin/staff/${encodeURIComponent(id)}/reset-password`, {});
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'New password made. They’ve been signed out everywhere.', data: res.data };
}
