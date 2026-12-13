import type { Metadata } from 'next';
import { STAFF_ROLE_LABEL, type StaffMember, can } from '@boldstone/shared';
import { Badge, Notice, PageHeader, Panel } from '@/components/admin/ui';
import { fmtDateTime } from '@/lib/admin-format';
import { getStaff, staffGet } from '@/lib/server-api';
import { AddStaffForm, StaffMemberControls } from './staff-forms';

export const metadata: Metadata = { title: 'Staff' };

export default async function StaffPage() {
  const me = await getStaff();
  if (!me || !can(me.roles, 'staff')) {
    return (
      <>
        <PageHeader title="Staff" />
        <Notice>Only the owner can manage staff.</Notice>
      </>
    );
  }
  const people = await staffGet<StaffMember[]>('/admin/staff');

  return (
    <>
      <PageHeader title="Staff" eyebrow={`${people.filter((p) => p.isActive).length} active`} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <ul className="space-y-3">
          {people.map((p) => (
            <li key={p.id}>
              <Panel className={p.isActive ? '' : 'opacity-70'}>
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {p.name} {p.id === me.id && <span className="text-sm font-normal text-ink-3">(you)</span>}
                    </p>
                    <p className="font-mono text-sm text-ink-3">{p.username}</p>
                    <p className="mt-1 text-xs text-ink-3">
                      {p.roles.map((r) => STAFF_ROLE_LABEL[r]).join(' · ')} · {p.lastLoginAt ? `last signed in ${fmtDateTime(p.lastLoginAt)}` : 'never signed in'}
                    </p>
                  </div>
                  {p.isActive ? (
                    <Badge className="border-leaf/40 bg-leaf-3 text-leaf">Active</Badge>
                  ) : (
                    <Badge>Switched off</Badge>
                  )}
                </div>
                <StaffMemberControls member={p} isMe={p.id === me.id} />
              </Panel>
            </li>
          ))}
        </ul>

        <div>
          <Panel title="Add a person">
            <p className="mb-4 text-sm text-ink-3">
              We make a username and a strong password for them. You see the password once and pass it on privately.
            </p>
            <AddStaffForm />
          </Panel>
        </div>
      </div>
    </>
  );
}
