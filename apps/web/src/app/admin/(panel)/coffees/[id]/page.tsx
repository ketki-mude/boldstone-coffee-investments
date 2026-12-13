import type { Metadata } from 'next';
import Link from 'next/link';
import type { AdminLotListItem, AdminProduct } from '@boldstone/shared';
import { Badge, Cell, Collapsible, PageHeader, Row, Table } from '@/components/admin/ui';
import { fmtDateTime, sizeLabel } from '@/lib/admin-format';
import { getFarms, getRegions } from '@/lib/data';
import { cn } from '@/lib/format';
import { staffGet } from '@/lib/server-api';
import { CoffeeForm } from '../coffee-form';
import { StockPanel } from '../stock-panel';

export const metadata: Metadata = { title: 'Edit coffee' };

const REASON: Record<string, string> = { RECEIVED: 'Bags added', ADJUSTED: 'Count fixed', SOLD: 'Sold' };

export default async function EditCoffeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [coffee, regions, farms, lots] = await Promise.all([
    staffGet<AdminProduct>(`/admin/coffees/${encodeURIComponent(id)}`),
    getRegions(),
    getFarms(),
    staffGet<AdminLotListItem[]>('/admin/lots'),
  ]);

  const sizeOf = (sku: string) => {
    const v = coffee.variants.find((x) => x.sku === sku);
    return v ? sizeLabel(v.weightGrams) : sku;
  };

  return (
    <>
      <PageHeader title={coffee.name} eyebrow="Coffee" back={{ href: '/admin/coffees', label: 'Coffees & stock' }}>
        <Badge className={coffee.isActive ? 'border-leaf/40 bg-leaf-3 text-leaf' : 'border-line-2 bg-paper-2 text-ink-3'}>
          {coffee.isActive ? 'On the shop' : 'Hidden from the shop'}
        </Badge>
        {coffee.isActive && (
          <Link href={`/shop/${coffee.slug}`} className="text-sm underline" target="_blank">
            View on shop ↗
          </Link>
        )}
      </PageHeader>

      <div className="space-y-6">
        <StockPanel variants={coffee.variants} />

        <CoffeeForm id={coffee.id} initial={coffee.input} regions={regions} farms={farms} lots={lots} />

        <Collapsible summary="Stock history: every bag added, sold or counted">
          {coffee.movements.length === 0 ? (
            <p className="text-sm text-ink-3">No stock movements yet.</p>
          ) : (
            <Table head={['When', 'Size', 'Bags', 'What', 'Note', 'Who']}>
              {coffee.movements.map((m, i) => (
                <Row key={i}>
                  <Cell label="When" className="tabular whitespace-nowrap text-ink-2">
                    {fmtDateTime(m.at)}
                  </Cell>
                  <Cell label="Size">{sizeOf(m.sku)}</Cell>
                  <Cell label="Bags" className={cn('tabular font-mono', m.delta < 0 ? 'text-cherry' : 'text-leaf')}>
                    {m.delta > 0 ? `+${m.delta}` : m.delta}
                  </Cell>
                  <Cell label="What">
                    {REASON[m.reason] ?? m.reason}
                    {m.orderNumber && (
                      <>
                        {' · '}
                        <Link href={`/admin/orders/${m.orderNumber}`} className="underline">
                          {m.orderNumber}
                        </Link>
                      </>
                    )}
                  </Cell>
                  <Cell label="Note" className="text-ink-2">
                    {m.note}
                  </Cell>
                  <Cell label="Who" className="text-ink-2">
                    {m.who}
                  </Cell>
                </Row>
              ))}
            </Table>
          )}
          <p className="mt-2 text-xs text-ink-3">The latest 60 changes.</p>
        </Collapsible>
      </div>
    </>
  );
}
