'use client';

import { createContext, useContext } from 'react';
import { type Permission, type StaffMe, can } from '@boldstone/shared';

const StaffContext = createContext<StaffMe | null>(null);

/** How many things are waiting (for the menu and tab counts). */
export interface WaitingCounts {
  toSend: number;
  attention: number;
  enquiries: number;
}
const CountsContext = createContext<WaitingCounts>({ toSend: 0, attention: 0, enquiries: 0 });

export function StaffProvider({ staff, counts, children }: { staff: StaffMe; counts?: WaitingCounts; children: React.ReactNode }) {
  return (
    <StaffContext.Provider value={staff}>
      <CountsContext.Provider value={counts ?? { toSend: 0, attention: 0, enquiries: 0 }}>{children}</CountsContext.Provider>
    </StaffContext.Provider>
  );
}

export function useWaitingCounts(): WaitingCounts {
  return useContext(CountsContext);
}

/** The signed-in staff member and what their roles allow (buttons hide; the API still checks). */
export function useStaff() {
  const staff = useContext(StaffContext);
  if (!staff) throw new Error('useStaff outside the admin');
  return { staff, can: (p: Permission) => can(staff.roles, p) };
}

const ROLE_FOR: Record<Permission, string> = { orders: 'Orders', content: 'Content', export: 'Orders or Content', staff: 'Owner' };

/**
 * Renders children only when the signed-in person may do this. Otherwise one grey line says so
 * (pass otherwise={null} to show nothing, e.g. for a small extra button).
 */
export function IfCan({ permission, children, otherwise }: { permission: Permission; children: React.ReactNode; otherwise?: React.ReactNode }) {
  const { can: allowed } = useStaff();
  if (allowed(permission)) return <>{children}</>;
  if (otherwise !== undefined) return <>{otherwise}</>;
  return (
    <p className="rounded-[3px] bg-paper-2 px-3 py-2.5 text-sm text-ink-3">
      You can view this. Changes need the {ROLE_FOR[permission]} role. Ask the owner if you need it.
    </p>
  );
}
