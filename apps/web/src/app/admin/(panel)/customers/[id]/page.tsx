import type { Metadata } from 'next';
import Link from 'next/link';
import { FREQUENCY_LABEL, type AdminCustomer, formatMoney } from '@boldstone/shared';
import { NotesPanel } from '@/components/admin/notes-panel';
import { Badge, Cell, Empty, KV, OrderStatusBadge, PageHeader, Panel, Row, Table } from '@/components/admin/ui';
import { fmtDate, fmtDateTime, grindLabel, sizeLabel } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';
import { SubscriptionStatusBadge } from '../../subscriptions/status-badge';

export const metadata: Metadata = { title: 'Customer' };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await staffGet<AdminCustomer>(`/admin/customers/${encodeURIComponent(id)}`);

  return (
    <>
      <PageHeader eyebrow="Customer" title={c.fullName || c.email} back={{ href: '/admin/customers', label: 'Customers' }}>
        {c.signedIn && <Badge className="border-leaf/40 bg-leaf-3 text-leaf">Signs in with Google</Badge>}
      </PageHeader>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-5">
          <Panel title="Orders">
            {c.recentOrders.length === 0 ? (
              <Empty>No orders yet.</Empty>
            ) : (
              <Table head={['Order', 'Date', 'Items', 'Total', 'Status']}>
                {c.recentOrders.map((o) => (
                  <Row key={o.number}>
                    <Cell label="Order">
                      <Link href={`/admin/orders/${o.number}`} className="font-mono text-sm underline underline-offset-2">
                        {o.number}
                      </Link>
                    </Cell>
                    <Cell label="Date">{fmtDateTime(o.createdAt)}</Cell>
                    <Cell label="Items" className="text-sm">
                      {o.itemsSummary}
                    </Cell>
                    <Cell label="Total" className="tabular">
                      {formatMoney(o.total)}
                    </Cell>
                    <Cell label="Status">
                      <OrderStatusBadge status={o.status} refunded={o.refunded.amount > 0} />
                    </Cell>
                  </Row>
                ))}
              </Table>
            )}
          </Panel>

          <Panel title="Subscriptions">
            {c.subscriptions.length === 0 ? (
              <p className="text-sm text-ink-3">No subscriptions.</p>
            ) : (
              <ul className="divide-y divide-line">
                {c.subscriptions.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <Link href={`/admin/subscriptions/${s.id}`} className="underline-offset-2 hover:underline">
                      {s.quantity} × {s.productName} {sizeLabel(s.weightGrams)}, {grindLabel(s.grind)}
                      <span className="block text-xs text-ink-3">
                        {FREQUENCY_LABEL[s.frequency]}
                        {s.status === 'ACTIVE' ? ` · next ${fmtDate(s.nextChargeOn)}` : ''}
                      </span>
                    </Link>
                    <SubscriptionStatusBadge s={s} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Details">
            <KV
              items={[
                ['Email', <a key="e" href={`mailto:${c.email}`} className="underline underline-offset-2">{c.email}</a>],
                ['Phone', c.phone ? <a key="p" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} className="underline underline-offset-2">{c.phone}</a> : '—'],
                [
                  'Address',
                  c.address
                    ? `${c.address.line1}, ${c.address.suburb} ${c.address.state} ${c.address.postcode}${c.address.directions ? ` (${c.address.directions})` : ''}`
                    : '—',
                ],
                ['Orders', String(c.orders)],
                ['Spent', formatMoney(c.spent)],
                ['First seen', fmtDate(c.createdAt)],
              ]}
            />
          </Panel>
          <NotesPanel entity="Customer" entityId={c.id} notes={c.notes} />
        </div>
      </div>
    </>
  );
}
