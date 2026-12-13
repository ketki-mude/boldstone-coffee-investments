import { redirect } from 'next/navigation';
import type { AdminToday } from '@boldstone/shared';
import { AdminNav } from '@/components/admin/admin-nav';
import { StaffProvider } from '@/components/admin/staff-context';
import { apiFetch, getStaff, staffToken } from '@/lib/server-api';

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const staff = await getStaff();
  if (!staff) redirect('/admin/login');
  const today = await apiFetch<AdminToday>('/admin/today', { token: await staffToken() });
  const counts = today.ok
    ? { toSend: today.data.toSend, attention: today.data.needsAttention, enquiries: today.data.newEnquiries }
    : { toSend: 0, attention: 0, enquiries: 0 };
  return (
    <StaffProvider staff={staff} counts={counts}>
      <div className="lg:flex">
        <AdminNav />
        <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </StaffProvider>
  );
}
