import { redirect } from 'next/navigation';
import { SyncAccountName } from '@/components/account-menu';
import { getCustomer } from '@/lib/server-api';
import { AccountNav } from './account-nav';

/** Account area: who's signed in and the menu on the left, the page on the right (one column on phones). */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const me = await getCustomer();
  if (!me) redirect('/account/sign-in');
  const initial = (me.fullName || me.email).trim().charAt(0).toUpperCase();
  return (
    <section className="container-x pb-24 pt-8 lg:pt-12">
      <SyncAccountName fullName={me.fullName} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
        <aside className="min-w-0 border-b border-line pb-4 lg:sticky lg:top-28 lg:self-start lg:border-b-0 lg:pb-0">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-forest font-display text-lg text-paper">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium text-ink">{me.fullName || 'Your account'}</p>
              <p className="truncate text-sm text-ink-3">{me.email}</p>
            </div>
          </div>
          <AccountNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
