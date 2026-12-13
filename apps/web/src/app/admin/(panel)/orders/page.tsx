import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminOrderList, ORDER_TABS, type OrderTab, type ToRoastRow } from '@boldstone/shared';
import { IfCan } from '@/components/admin/staff-context';
import { Empty, PageHeader, Pagination, SearchForm, Tabs } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { staffGet } from '@/lib/server-api';
import { ToRoast } from '../roasts/to-roast';
import { OrdersTable } from './orders-table';

export const metadata: Metadata = { title: 'Orders' };

const EMPTY: Record<OrderTab, string> = {
  new: 'No new orders. Paid orders appear here, oldest first.',
  roasting: 'Nothing is being roasted right now.',
  packed: 'Nothing packed and waiting to ship.',
  shipped: 'No orders on their way.',
  delivered: 'No delivered orders yet.',
  'awaiting-payment': 'No unpaid checkouts. Unpaid ones are cancelled after an hour.',
  cancelled: 'No cancelled orders.',
  all: 'No orders yet.',
};

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const tab: OrderTab = ORDER_TABS.some((t) => t.id === sp.tab) ? (sp.tab as OrderTab) : 'new';
  const q = sp.q?.trim() ?? '';
  const page = Math.max(1, Number(sp.page) || 1);

  const qs = (extra: Record<string, string | number>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ tab, ...(q ? { q } : {}), ...extra })) params.set(k, String(v));
    return `/admin/orders?${params.toString()}`;
  };

  const list = await staffGet<AdminOrderList>(
    `/admin/orders?tab=${tab}&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`,
  );
  const toRoast = tab === 'new' ? await staffGet<ToRoastRow[]>('/admin/orders-to-roast') : [];

  return (
    <>
      <PageHeader title="Orders">
        <IfCan permission="export">
          <Link href="/admin/export/orders" prefetch={false} className={buttonClass('secondary', 'sm')}>
            Download CSV
          </Link>
        </IfCan>
      </PageHeader>

      <Tabs
        tabs={ORDER_TABS.map((t) => ({ id: t.id, label: t.label, count: list.counts[t.id] }))}
        active={tab}
        hrefFor={(id) => {
          const params = new URLSearchParams({ tab: id, ...(q ? { q } : {}) });
          return `/admin/orders?${params.toString()}`;
        }}
      />
      <SearchForm placeholder="Order number, name, email or tracking" defaultValue={q} hidden={{ tab }} />

      {tab === 'new' && toRoast.length > 0 && (
        <div className="mb-5">
          <ToRoast rows={toRoast} showRoastsLink />
        </div>
      )}

      {list.items.length === 0 ? (
        <Empty>{q ? `No orders match “${q}”.` : EMPTY[tab]}</Empty>
      ) : (
        <OrdersTable items={list.items} tab={tab} />
      )}

      <Pagination page={list.page} pageSize={list.pageSize} total={list.total} hrefFor={(p) => qs({ page: p })} />
    </>
  );
}
