'use client';

import { useState } from 'react';
import { STAFF_ROLES, STAFF_ROLE_HELP, STAFF_ROLE_LABEL, type StaffCredentials, type StaffMember, type StaffRole } from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { ConfirmButton } from '@/components/admin/confirm-button';
import { Field, INPUT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { addStaff, resetPassword, setActive, updateRoles } from './actions';

function RoleBoxes({ selected, compact = false }: { selected: StaffRole[]; compact?: boolean }) {
  return (
    <fieldset className={compact ? 'flex flex-wrap gap-x-4 gap-y-1.5' : 'space-y-2'}>
      <legend className="sr-only">Roles</legend>
      {STAFF_ROLES.map((r) => (
        <label key={r} className="flex items-start gap-2 text-[0.9375rem]">
          <input type="checkbox" name="roles" value={r} defaultChecked={selected.includes(r)} className="mt-1 size-4 accent-[#0f6e5a]" />
          <span>
            <span className="font-medium">{STAFF_ROLE_LABEL[r]}</span>
            {!compact && <span className="block text-xs text-ink-3">{STAFF_ROLE_HELP[r]}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Shown once after adding someone or resetting a password. */
function Credentials({ creds, onClose }: { creds: StaffCredentials; onClose: () => void }) {
  const [copied, setCopied] = useState('');
  const copy = async (what: string, value: string) => {
    await navigator.clipboard.writeText(value).catch(() => undefined);
    setCopied(what);
  };
  return (
    <div role="status" className="mt-4 rounded-[4px] border-2 border-sun bg-[#fbf1dc] p-4">
      <p className="font-medium">Copy these now — the password won’t be shown again. Send it privately.</p>
      <dl className="mt-3 space-y-2 font-mono text-[0.9375rem]">
        {(
          [
            ['Username', creds.username],
            ['Password', creds.password],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-center gap-3">
            <dt className="w-20 font-sans text-sm text-ink-3">{label}</dt>
            <dd className="select-all rounded-[3px] bg-white px-2 py-1">{value}</dd>
            <button type="button" className={buttonClass('ghost', 'sm')} onClick={() => copy(label, value)}>
              {copied === label ? 'Copied' : 'Copy'}
            </button>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-ink-3">They sign in at /admin and can change the password under “My password”.</p>
      <button type="button" className={buttonClass('secondary', 'sm', 'mt-3')} onClick={onClose}>
        Done, I’ve copied them
      </button>
    </div>
  );
}

export function AddStaffForm() {
  const [creds, setCreds] = useState<StaffCredentials | null>(null);
  const onResult = (r: ActionResult) => {
    if (r.ok && r.data) setCreds(r.data as StaffCredentials);
  };
  return (
    <>
      <ActionForm action={addStaff} resetOnSuccess onResult={onResult} className="space-y-4">
        <Field label="Name">
          <input name="name" required minLength={2} maxLength={80} autoComplete="off" className={INPUT} />
        </Field>
        <div>
          <p className="mb-1.5 text-sm font-medium text-ink-2">Roles</p>
          <RoleBoxes selected={[]} />
        </div>
        <Field label="Username" hint="Optional. Leave empty and we’ll use their first name.">
          <input name="username" autoCapitalize="none" spellCheck={false} maxLength={31} pattern="[a-z0-9][a-z0-9._\-]{1,30}" className={INPUT} />
        </Field>
        <SubmitButton pendingLabel="Adding…">Add person</SubmitButton>
      </ActionForm>
      {creds && <Credentials creds={creds} onClose={() => setCreds(null)} />}
    </>
  );
}

export function StaffMemberControls({ member, isMe }: { member: StaffMember; isMe: boolean }) {
  const [creds, setCreds] = useState<StaffCredentials | null>(null);
  return (
    <div className="space-y-3">
      <ActionForm action={updateRoles.bind(null, member.id)} className="flex flex-wrap items-center gap-3">
        <RoleBoxes selected={member.roles} compact />
        <SubmitButton size="sm" variant="secondary">
          Save roles
        </SubmitButton>
      </ActionForm>
      <div className="flex flex-wrap items-start gap-2">
        <ActionForm action={resetPassword.bind(null, member.id)} onResult={(r) => r.ok && r.data && setCreds(r.data as StaffCredentials)}>
          <ConfirmButton size="sm" question="Make a new password and sign them out?" confirmLabel="Yes, reset">
            Reset password
          </ConfirmButton>
        </ActionForm>
        {!isMe && (
          <ActionForm action={setActive.bind(null, member.id, !member.isActive)}>
            {member.isActive ? (
              <ConfirmButton danger size="sm" question="They’ll be signed out and can’t sign in." confirmLabel="Switch off">
                Switch off
              </ConfirmButton>
            ) : (
              <SubmitButton size="sm" variant="secondary">
                Switch back on
              </SubmitButton>
            )}
          </ActionForm>
        )}
      </div>
      {creds && <Credentials creds={creds} onClose={() => setCreds(null)} />}
    </div>
  );
}
