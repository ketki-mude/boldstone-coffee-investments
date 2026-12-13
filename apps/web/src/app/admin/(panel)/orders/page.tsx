import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminOrderList, ORDER_TABS, type OrderTab, toOrderTab } from '@boldstone/shared';
import { IfCan } from '@/components/admin/staff-context';
import { Empty, PageHeader, Pagination, SearchForm, Tabs } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { staffGet } from '@/lib/server-api';
import { OrdersTable, ToSendList } from './orders-table';

export const metadata: Metadata = { title: 'Orders' };

const EMPTY: Record<OrderTab, string> = {
  'to-send': 'Nothing to send. Paid orders show up here, oldest first.',
  sent: 'Nothing sent yet.',
  all: 'No orders yet.',
};

/** Orders: To send → Sent (like Shopify's Unfulfilled → Fulfilled). All orders has everything else. */
export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? '';
  // A search looks through every order, not just one tab.
  const tab: OrderTab = q && !sp.tab ? 'all' : toOrderTab(sp.tab);
  const page = Math.max(1, Number(sp.page) || 1);

  const qs = (extra: Record<string, string | number>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ tab, ...(q ? { q } : {}), ...extra })) params.set(k, String(v));
    return `/admin/orders?${params.toString()}`;
  };

  const list = await staffGet<AdminOrderList>(`/admin/orders?tab=${tab}&page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`);

  return (
    <>
      <PageHeader title="Orders">
        <IfCan permission="export" otherwise={null}>
          <Link href="/admin/export/orders" prefetch={false} className={buttonClass('ghost', 'sm')}>
            Download all (CSV)
          </Link>
        </IfCan>
      </PageHeader>

      <div className="mb-2 flex flex-wrap items-start justify-between gap-x-6">
        <Tabs
          tabs={ORDER_TABS.map((t) => ({ id: t.id, label: t.label, count: t.id === 'all' ? undefined : list.counts[t.id] }))}
          active={tab}
          hrefFor={(id) => {
            const params = new URLSearchParams({ tab: id, ...(q ? { q } : {}) });
            return `/admin/orders?${params.toString()}`;
          }}
        />
        <SearchForm placeholder="Find: order number, name, email or tracking" defaultValue={q} hidden={{ tab: q ? tab : 'all' }} />
      </div>

      {list.items.length === 0 ? (
        <Empty>{q ? `No orders match “${q}”.` : EMPTY[tab]}</Empty>
      ) : tab === 'to-send' ? (
        <ToSendList items={list.items} />
      ) : (
        <OrdersTable items={list.items} showTracking={tab === 'sent'} />
      )}

      <Pagination page={list.page} pageSize={list.pageSize} total={list.total} hrefFor={(p) => qs({ page: p })} />

      {tab === 'to-send' && (
        <p className="mt-6 text-sm text-ink-3">
          Roasting to order?{' '}
          <Link href="/admin/roasts" className="underline underline-offset-2 hover:text-ink">
            See how many bags of each coffee these orders need
          </Link>
          .
        </p>
      )}
    </>
  );
}
