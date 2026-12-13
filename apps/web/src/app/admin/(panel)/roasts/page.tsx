import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminLotListItem, type AdminProduct, type AdminProductListItem, type RoastView, type ToRoastRow } from '@boldstone/shared';
import { SectionTabs } from '@/components/admin/admin-nav';
import { IfCan } from '@/components/admin/staff-context';
import { Cell, Empty, PageHeader, Row, Table } from '@/components/admin/ui';
import { addMonthsIso, fmtDate, sizeLabel, todayIso } from '@/lib/admin-format';
import { apiFetch, staffGet, staffToken } from '@/lib/server-api';
import { RecordRoastForm } from './record-roast-form';
import { ToRoast } from './to-roast';

export const metadata: Metadata = { title: 'Roasts & labels' };

export default async function RoastsPage() {
  const [toRoast, roasts, coffees, lots] = await Promise.all([
    staffGet<ToRoastRow[]>('/admin/orders-to-roast'),
    staffGet<RoastView[]>('/admin/roasts'),
    staffGet<AdminProductListItem[]>('/admin/coffees'),
    staffGet<AdminLotListItem[]>('/admin/lots'),
  ]);
  // Each coffee's usual green lot fills the form in (the list endpoint doesn't carry it).
  const token = await staffToken();
  const details = await Promise.all(coffees.map((c) => apiFetch<AdminProduct>(`/admin/coffees/${encodeURIComponent(c.id)}`, { token })));
  const coffeeOptions = coffees.map((c, i) => {
    const lotCode = details[i].ok ? details[i].data.input.lotCode : undefined;
    const sizes = [...new Set(c.variants.filter((v) => v.isActive).map((v) => v.weightGrams))].sort((a, b) => a - b);
    return { id: c.id, name: c.name, isActive: c.isActive, sizes, ...(lotCode ? { lotCode } : {}) };
  });
  const lotOptions = lots.map((l) => ({ code: l.code, name: l.name }));
  const today = todayIso();

  return (
    <>
      <SectionTabs group="coffees" />
      <PageHeader title="Roasts & labels" />
      <p className="-mt-2 mb-6 max-w-3xl text-[0.9375rem] text-ink-2">
        After each roast, record it here. You get a bag code for each size to print on the labels: customers scan it to see the farm
        their coffee came from. If you pack bags straight away, add them too and they go into stock.
      </p>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <IfCan permission="orders">
          <RecordRoastForm coffees={coffeeOptions} lots={lotOptions} today={today} bestBefore={addMonthsIso(today, 6)} />
        </IfCan>
        <ToRoast rows={toRoast} />
      </div>

      <h2 className="mb-3 mt-8 text-[1.05rem] font-semibold">Past roasts</h2>
      {roasts.length === 0 ? (
        <Empty>No roasts recorded yet.</Empty>
      ) : (
        <Table head={['Roasted', 'Coffee', 'Bag codes', '']}>
          {roasts.map((r) => (
            <Row key={r.code}>
              <Cell label="Roasted" className="whitespace-nowrap">
                {fmtDate(r.roastedOn)}
              </Cell>
              <Cell label="Coffee">
                {r.productName}
                <span className="block text-xs text-ink-3">{r.greenKg} kg green coffee</span>
              </Cell>
              <Cell label="Bag codes" className="text-sm">
                {r.traceCodes.map((t) => (
                  <span key={t.code} className="block">
                    {sizeLabel(t.weightGrams)}:{' '}
                    <a href={`/trace/${t.code}`} target="_blank" rel="noreferrer" className="font-mono underline">
                      {t.code}
                    </a>
                  </span>
                ))}
              </Cell>
              <Cell>
                <Link href={`/admin/roasts/${r.code}/labels`} className="text-sm font-medium underline">
                  Print labels
                </Link>
              </Cell>
            </Row>
          ))}
        </Table>
      )}
    </>
  );
}
