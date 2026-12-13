import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminToday, formatMoney } from '@boldstone/shared';
import { PageHeader, Panel } from '@/components/admin/ui';
import { sizeLabel } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { getStaff, staffGet } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Today' };

export default async function TodayPage() {
  const [today, staff] = await Promise.all([staffGet<AdminToday>('/admin/today'), getStaff()]);
  const tiles: { label: string; value: number; href: string; urgent?: boolean; hint: string }[] = [
    { label: 'New orders', value: today.newOrders, href: '/admin/orders?tab=new', urgent: today.newOrders > 0, hint: 'Paid, waiting to be roasted' },
    { label: 'Roasting', value: today.roasting, href: '/admin/orders?tab=roasting', hint: 'Being roasted now' },
    { label: 'To ship', value: today.packed, href: '/admin/orders?tab=packed', urgent: today.packed > 0, hint: 'Packed, add tracking to send' },
    { label: 'Needs attention', value: today.needsAttention, href: '/admin/subscriptions?tab=attention', urgent: today.needsAttention > 0, hint: 'Subscription payments that failed' },
    { label: 'New enquiries', value: today.newEnquiries, href: '/admin/enquiries?stage=NEW', urgent: today.newEnquiries > 0, hint: 'Wholesale and green coffee' },
    { label: 'Awaiting payment', value: today.awaitingPayment, href: '/admin/orders?tab=awaiting-payment', hint: 'Cancelled after an hour if unpaid' },
  ];
  const hour = Number(new Intl.DateTimeFormat('en-AU', { hour: 'numeric', hour12: false, timeZone: 'Australia/Melbourne' }).format(new Date()));
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <PageHeader title={`${greeting}, ${staff?.name.split(' ')[0] ?? 'there'}`} eyebrow="Today">
        <p className="text-sm text-ink-3">
          This week: <strong className="text-ink">{formatMoney(today.salesThisWeek)}</strong> from {today.ordersThisWeek} order
          {today.ordersThisWeek === 1 ? '' : 's'}
        </p>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className={cn(
              'group rounded-[4px] border bg-white/70 p-4 transition-colors hover:border-ink',
              t.urgent ? 'border-cherry/40' : 'border-line',
            )}
          >
            <p className="text-sm text-ink-2">{t.label}</p>
            <p className={cn('tabular mt-1 font-display text-[2.6rem] leading-none', t.urgent && 'text-cherry')}>{t.value}</p>
            <p className="mt-2 text-xs text-ink-3">{t.hint}</p>
          </Link>
        ))}
      </div>

      <Panel title="Low stock" className="mt-6" actions={<Link href="/admin/coffees" className="text-sm underline">Coffees & stock</Link>}>
        {today.lowStock.length === 0 ? (
          <p className="text-sm text-ink-3">Every size is above its low-stock level.</p>
        ) : (
          <ul className="divide-y divide-line">
            {today.lowStock.map((s, i) => (
              <li key={i} className="flex items-center justify-between py-2 text-[0.9375rem]">
                <span>
                  {s.productName} <span className="text-ink-3">{sizeLabel(s.weightGrams)}</span>
                </span>
                <span className={cn('tabular font-mono', s.left === 0 ? 'text-cherry' : 'text-ink-2')}>
                  {s.left === 0 ? 'Sold out' : `${s.left} left`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
