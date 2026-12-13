import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminCustomerListItem, type Paged, formatMoney } from '@boldstone/shared';
import { SectionTabs } from '@/components/admin/admin-nav';
import { IfCan } from '@/components/admin/staff-context';
import { Badge, Cell, Empty, PageHeader, Pagination, Row, SearchForm, Table } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { fmtDate } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Customers' };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q, page: rawPage } = await searchParams;
  const page = Math.max(1, Number(rawPage) || 1);
  const query = new URLSearchParams({ page: String(page), ...(q ? { q } : {}) });
  const data = await staffGet<Paged<AdminCustomerListItem>>(`/admin/customers?${query}`);

  return (
    <>
      <SectionTabs group="customers" />
      <PageHeader title="Customers" eyebrow={`${data.total} customer${data.total === 1 ? '' : 's'}`}>
        <IfCan permission="export" otherwise={null}>
          <a href="/admin/export/customers" className={buttonClass('ghost', 'sm')}>
            Download all (CSV)
          </a>
        </IfCan>
      </PageHeader>
      <SearchForm placeholder="Name, email or phone" defaultValue={q} />

      {data.items.length === 0 ? (
        <Empty>{q ? 'No customers match that search.' : 'No customers yet.'}</Empty>
      ) : (
        <Table head={['Customer', 'Phone', 'Orders', 'Spent', 'Subscriptions', 'Last order']}>
          {data.items.map((c) => (
            <Row key={c.id}>
              <Cell label="Customer">
                <Link href={`/admin/customers/${c.id}`} className="font-medium underline-offset-2 hover:underline">
                  {c.fullName || c.email}
                </Link>
                <span className="block text-xs text-ink-3">{c.email}</span>
                {c.signedIn && <Badge className="mt-1 border-leaf/40 bg-leaf-3 text-leaf">Has an account</Badge>}
              </Cell>
              <Cell label="Phone">{c.phone || '—'}</Cell>
              <Cell label="Orders" className="tabular">
                {c.orders}
              </Cell>
              <Cell label="Spent" className="tabular">
                {formatMoney(c.spent)}
              </Cell>
              <Cell label="Subscriptions" className="tabular">
                {c.activeSubscriptions || '—'}
              </Cell>
              <Cell label="Last order">{c.lastOrderAt ? fmtDate(c.lastOrderAt) : '—'}</Cell>
            </Row>
          ))}
        </Table>
      )}
      <Pagination
        page={data.page}
        pageSize={data.pageSize}
        total={data.total}
        hrefFor={(p) => `/admin/customers?${new URLSearchParams({ page: String(p), ...(q ? { q } : {}) })}`}
      />
    </>
  );
}
