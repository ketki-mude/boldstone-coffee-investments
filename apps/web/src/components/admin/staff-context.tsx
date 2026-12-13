'use client';

import { createContext, useContext } from 'react';
import { type Permission, type StaffMe, can } from '@boldstone/shared';

const StaffContext = createContext<StaffMe | null>(null);

export function StaffProvider({ staff, children }: { staff: StaffMe; children: React.ReactNode }) {
  return <StaffContext.Provider value={staff}>{children}</StaffContext.Provider>;
}

/** The signed-in staff member and what their roles allow (buttons hide; the API still checks). */
export function useStaff() {
  const staff = useContext(StaffContext);
  if (!staff) throw new Error('useStaff outside the admin');
  return { staff, can: (p: Permission) => can(staff.roles, p) };
}

/** Renders children only when the signed-in person may do this. */
export function IfCan({ permission, children, otherwise = null }: { permission: Permission; children: React.ReactNode; otherwise?: React.ReactNode }) {
  const { can: allowed } = useStaff();
  return <>{allowed(permission) ? children : otherwise}</>;
}
