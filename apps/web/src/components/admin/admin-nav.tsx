'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { STAFF_ROLE_LABEL } from '@boldstone/shared';
import { cn } from '@/lib/format';
import { useStaff, useWaitingCounts } from './staff-context';

type Count = 'toSend' | 'attention' | 'enquiries';

/**
 * Five places, like Shopify's admin. Pages that belong together are tabs inside one place
 * (e.g. Customers · Subscriptions · Newsletter), so the menu stays short.
 */
export const ADMIN_GROUPS: {
  id: string;
  label: string;
  href: string;
  count?: Count;
  tabs?: { href: string; label: string; count?: Count }[];
}[] = [
  { id: 'home', label: 'Home', href: '/admin' },
  { id: 'orders', label: 'Orders', href: '/admin/orders', count: 'toSend' },
  {
    id: 'customers',
    label: 'Customers',
    href: '/admin/customers',
    count: 'attention',
    tabs: [
      { href: '/admin/customers', label: 'Customers' },
      { href: '/admin/subscriptions', label: 'Subscriptions', count: 'attention' },
      { href: '/admin/newsletter', label: 'Newsletter' },
    ],
  },
  {
    id: 'coffees',
    label: 'Coffees',
    href: '/admin/coffees',
    tabs: [
      { href: '/admin/coffees', label: 'Coffees & stock' },
      { href: '/admin/roasts', label: 'Roasts & labels' },
    ],
  },
  {
    id: 'wholesale',
    label: 'Wholesale',
    href: '/admin/enquiries',
    count: 'enquiries',
    tabs: [
      { href: '/admin/enquiries', label: 'Enquiries', count: 'enquiries' },
      { href: '/admin/lots', label: 'Green lots' },
    ],
  },
];

const under = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function groupOf(pathname: string) {
  return ADMIN_GROUPS.find((g) => (g.href === '/admin' ? pathname === '/admin' : (g.tabs ?? [g]).some((t) => under(pathname, t.href))));
}

function CountPill({ n, className }: { n?: number; className?: string }) {
  if (!n) return null;
  return <span className={cn('tabular rounded-full bg-cherry px-1.5 font-mono text-[0.6875rem] text-paper', className)}>{n}</span>;
}

export function AdminNav() {
  const counts = useWaitingCounts();
  const pathname = usePathname();
  const router = useRouter();
  const { staff, can } = useStaff();
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = groupOf(pathname)?.id;
  useEffect(() => setMenuOpen(false), [pathname]);

  const signOut = async () => {
    setBusy(true);
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => null);
    router.replace('/admin/login');
    router.refresh();
  };

  return (
    <aside className="no-print bg-forest text-paper lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-56 lg:shrink-0 lg:flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
        <Link href="/admin" className="block">
          <span className="eyebrow block text-sun">Boldstone</span>
          <span className="font-display text-xl">Back office</span>
        </Link>
        <button
          type="button"
          className="rounded-[3px] border border-paper/30 px-3 py-1.5 text-sm lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="admin-menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? 'Close' : 'Menu'}
          <CountPill n={counts.toSend + counts.attention + counts.enquiries} className="ml-2" />
        </button>
      </div>

      <div id="admin-menu" className={cn('lg:flex lg:flex-1 lg:flex-col', menuOpen ? 'block' : 'hidden')}>
        <nav aria-label="Back office" className="space-y-0.5 px-2 pb-3 lg:px-3">
          {ADMIN_GROUPS.map((g) => (
            <Link
              key={g.id}
              href={g.href}
              aria-current={active === g.id ? 'page' : undefined}
              className={cn(
                'flex h-11 items-center justify-between gap-3 rounded-[3px] px-3 text-[0.9375rem]',
                active === g.id ? 'bg-paper text-ink' : 'text-paper/85 hover:bg-paper/10 hover:text-paper',
              )}
            >
              {g.label}
              <CountPill n={g.count ? counts[g.count] : 0} />
            </Link>
          ))}
        </nav>

        <div className="mt-auto border-t border-paper/15 px-5 py-4 text-sm">
          <p className="font-medium">{staff.name}</p>
          <p className="text-xs text-paper/60">{staff.roles.map((r) => STAFF_ROLE_LABEL[r]).join(' · ')}</p>
          <div className="mt-3 flex flex-col items-start gap-1.5 text-[0.8125rem]">
            {can('staff') && (
              <Link href="/admin/staff" className={cn('hover:text-paper', under(pathname, '/admin/staff') ? 'text-paper underline' : 'text-paper/80')}>
                Staff & logins
              </Link>
            )}
            <Link href="/admin/password" className="text-paper/80 hover:text-paper">
              My password
            </Link>
            <Link href="/" className="text-paper/80 hover:text-paper">
              View the shop ↗
            </Link>
            <button type="button" disabled={busy} className="text-paper/80 hover:text-paper" onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Tabs at the top of a place that has more than one list (Customers · Subscriptions · Newsletter). */
export function SectionTabs({ group }: { group: 'customers' | 'coffees' | 'wholesale' }) {
  const pathname = usePathname();
  const counts = useWaitingCounts();
  const tabs = ADMIN_GROUPS.find((g) => g.id === group)?.tabs ?? [];
  return (
    <nav aria-label="Sections" className="no-print -mt-1 mb-5 flex gap-6 overflow-x-auto border-b border-line scrollbar-none">
      {tabs.map((t) => {
        const on = under(pathname, t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? 'page' : undefined}
            className={cn(
              '-mb-px flex shrink-0 items-center gap-2 border-b-2 pb-2.5 pt-1 text-[0.9375rem]',
              on ? 'border-ink font-medium text-ink' : 'border-transparent text-ink-3 hover:text-ink',
            )}
          >
            {t.label}
            <CountPill n={t.count ? counts[t.count] : 0} />
          </Link>
        );
      })}
    </nav>
  );
}
