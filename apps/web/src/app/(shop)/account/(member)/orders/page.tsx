import type { Metadata } from 'next';
import { type AccountOrderSummary, formatMoney } from '@boldstone/shared';
import { LinkButton } from '@/components/ui';
import { fmtDate } from '@/lib/admin-format';
import { customerGet, getCustomer } from '@/lib/server-api';
import { AccountHeading, OrderProgress, OrderStatusPill } from '../account-ui';

export const metadata: Metadata = { title: 'Your orders', robots: { index: false } };

export default async function MyOrdersPage() {
  const [orders, me] = await Promise.all([customerGet<AccountOrderSummary[]>('/account/orders', '/account/orders'), getCustomer()]);

  return (
    <>
      <AccountHeading title="Orders">Track your coffee, see what you ordered and get help with an order.</AccountHeading>

      {orders.length === 0 ? (
        <div className="rounded-[4px] border border-line bg-white/40 p-6 sm:p-8">
          <p className="font-display text-2xl">No orders yet</p>
          <p className="mt-2 max-w-prose text-ink-2">
            Orders placed with {me?.email ?? 'your email'} show up here with tracking, including any you placed as a guest before signing in.
          </p>
          <LinkButton href="/shop" className="mt-6" arrow>
            Shop coffee
          </LinkButton>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.number} className="overflow-hidden rounded-[4px] border border-line">
              <dl className="flex flex-wrap gap-x-10 gap-y-2 border-b border-line bg-paper-2/50 px-5 py-3 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-ink-3">Placed</dt>
                  <dd className="mt-0.5 text-ink">{fmtDate(o.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-ink-3">Total</dt>
                  <dd className="tabular mt-0.5 text-ink">{o.total.amount === 0 ? 'Free' : formatMoney(o.total)}</dd>
                </div>
                <div className="ml-auto text-right">
                  <dt className="text-xs uppercase tracking-[0.08em] text-ink-3">Order</dt>
                  <dd className="mt-0.5 font-mono text-ink">{o.number}</dd>
                </div>
              </dl>
              <div className="flex flex-wrap items-end justify-between gap-4 bg-white/40 px-5 py-4">
                <div className="min-w-0 flex-1 basis-64">
                  <OrderStatusPill status={o.status} refunded={o.refunded.amount > 0} />
                  <p className="mt-2.5 text-[0.9375rem] text-ink">{o.itemsSummary}</p>
                  <OrderProgress status={o.status} className="mt-3 max-w-sm" />
                </div>
                <LinkButton href={`/account/orders/${o.number}`} variant="secondary" size="sm">
                  View order
                </LinkButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
