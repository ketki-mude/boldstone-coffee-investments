'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { STAFF_ROLE_LABEL } from '@boldstone/shared';
import { cn } from '@/lib/format';
import { useStaff } from './staff-context';

const SECTIONS: { href: string; label: string; ownerOnly?: boolean }[] = [
  { href: '/admin', label: 'Today' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/roasts', label: 'Roasts' },
  { href: '/admin/subscriptions', label: 'Subscriptions' },
  { href: '/admin/customers', label: 'Customers' },
  { href: '/admin/enquiries', label: 'Enquiries' },
  { href: '/admin/coffees', label: 'Coffees & stock' },
  { href: '/admin/lots', label: 'Green lots' },
  { href: '/admin/newsletter', label: 'Newsletter' },
  { href: '/admin/staff', label: 'Staff', ownerOnly: true },
];

export function AdminNav({ counts }: { counts: { newOrders: number; attention: number; enquiries: number } }) {
  const pathname = usePathname();
  const router = useRouter();
  const { staff, can } = useStaff();
  const [busy, setBusy] = useState(false);
  const badge: Record<string, number> = {
    '/admin/orders': counts.newOrders,
    '/admin/subscriptions': counts.attention,
    '/admin/enquiries': counts.enquiries,
  };
  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  return (
    <aside className="no-print border-b border-line bg-forest text-paper lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
        <Link href="/admin" className="block">
          <span className="eyebrow block text-sun">Boldstone</span>
          <span className="font-display text-xl">Back office</span>
        </Link>
        <Link href="/" className="text-xs text-paper/60 hover:text-paper lg:mt-1 lg:inline-block">
          View shop ↗
        </Link>
      </div>
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-2 scrollbar-none lg:block lg:space-y-0.5 lg:px-3">
        {SECTIONS.filter((s) => !s.ownerOnly || can('staff')).map((s) => (
          <Link
            key={s.href}
            href={s.href}
            aria-current={isActive(s.href) ? 'page' : undefined}
            className={cn(
              'flex h-9 shrink-0 items-center justify-between gap-3 rounded-[3px] px-3 text-sm whitespace-nowrap',
              isActive(s.href) ? 'bg-paper text-ink' : 'text-paper/80 hover:bg-paper/10 hover:text-paper',
            )}
          >
            {s.label}
            {badge[s.href] ? (
              <span className={cn('tabular rounded-full px-1.5 font-mono text-[0.6875rem]', isActive(s.href) ? 'bg-cherry text-paper' : 'bg-cherry text-paper')}>
                {badge[s.href]}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
      <div className="hidden border-t border-paper/15 px-5 py-4 text-sm lg:absolute lg:bottom-0 lg:block lg:w-60">
        <p className="font-medium">{staff.name}</p>
        <p className="text-xs text-paper/60">{staff.roles.map((r) => STAFF_ROLE_LABEL[r]).join(' · ')}</p>
        <div className="mt-3 flex gap-3 text-xs">
          <Link href="/admin/password" className="text-paper/80 underline hover:text-paper">
            My password
          </Link>
          <button
            type="button"
            disabled={busy}
            className="text-paper/80 underline hover:text-paper"
            onClick={async () => {
              setBusy(true);
              await fetch('/api/admin/logout', { method: 'POST' }).catch(() => null);
              router.replace('/admin/login');
              router.refresh();
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}

/** Phone and tablet: who's signed in and sign out, under the content. */
export function AdminFooterMobile() {
  const router = useRouter();
  const { staff } = useStaff();
  return (
    <div className="no-print mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm text-ink-3 lg:hidden">
      <span>
        Signed in as <strong className="text-ink">{staff.name}</strong>
      </span>
      <Link href="/admin/password" className="underline">
        My password
      </Link>
      <button
        type="button"
        className="underline"
        onClick={async () => {
          await fetch('/api/admin/logout', { method: 'POST' }).catch(() => null);
          router.replace('/admin/login');
          router.refresh();
        }}
      >
        Sign out
      </button>
    </div>
  );
}
