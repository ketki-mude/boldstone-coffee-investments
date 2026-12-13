import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminLotListItem, type AdminProduct, type AdminProductListItem, ROAST_LABEL, type RoastView, type ToRoastRow } from '@boldstone/shared';
import { IfCan } from '@/components/admin/staff-context';
import { Cell, Empty, PageHeader, Row, Table } from '@/components/admin/ui';
import { addMonthsIso, fmtDate, sizeLabel, todayIso } from '@/lib/admin-format';
import { apiFetch, staffGet, staffToken } from '@/lib/server-api';
import { RecordRoastForm } from './record-roast-form';
import { ToRoast } from './to-roast';

export const metadata: Metadata = { title: 'Roasts' };

export default async function RoastsPage() {
  const [toRoast, roasts, coffees, lots] = await Promise.all([
    staffGet<ToRoastRow[]>('/admin/orders-to-roast'),
    staffGet<RoastView[]>('/admin/roasts'),
    staffGet<AdminProductListItem[]>('/admin/coffees'),
    staffGet<AdminLotListItem[]>('/admin/lots'),
  ]);
  // Each coffee's linked green lot pre-fills the form (the list endpoint doesn't carry it).
  const token = await staffToken();
  const details = await Promise.all(coffees.map((c) => apiFetch<AdminProduct>(`/admin/coffees/${encodeURIComponent(c.id)}`, { token })));
  const coffeeOptions = coffees.map((c, i) => {
    const lotCode = details[i].ok ? details[i].data.input.lotCode : undefined;
    return { id: c.id, name: c.name, isActive: c.isActive, ...(lotCode ? { lotCode } : {}) };
  });
  const lotOptions = lots.map((l) => ({ code: l.code, name: l.name }));
  const today = todayIso();

  return (
    <>
      <PageHeader title="Roasts" />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ToRoast rows={toRoast} />
        <IfCan permission="orders">
          <RecordRoastForm coffees={coffeeOptions} lots={lotOptions} today={today} bestBefore={addMonthsIso(today, 6)} />
        </IfCan>
      </div>

      <h2 className="mb-3 mt-8 text-[1.05rem] font-semibold">Past roasts</h2>
      {roasts.length === 0 ? (
        <Empty>No roasts recorded yet. Record one above to create trace codes for the bags.</Empty>
      ) : (
        <Table head={['Roast', 'Coffee', 'Green lot', 'Weight', 'Trace codes', '']}>
          {roasts.map((r) => (
            <Row key={r.code}>
              <Cell label="Roast">
                <span className="font-mono">{r.code}</span>
                <span className="block text-xs text-ink-3">{fmtDate(r.roastedOn)}</span>
              </Cell>
              <Cell label="Coffee">
                {r.productName}
                <span className="block text-xs text-ink-3">{ROAST_LABEL[r.roastLevel]}</span>
              </Cell>
              <Cell label="Green lot" className="font-mono text-sm">
                {r.lotCode ?? '—'}
              </Cell>
              <Cell label="Weight" className="tabular whitespace-nowrap text-sm">
                {r.greenKg} kg green
                {r.roastedKg !== undefined && <span className="block text-ink-3">{r.roastedKg} kg roasted</span>}
              </Cell>
              <Cell label="Trace codes" className="text-sm">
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
                <Link href={`/admin/roasts/${r.code}/labels`} className="text-sm underline">
                  Bag labels
                </Link>
              </Cell>
            </Row>
          ))}
        </Table>
      )}
      {roasts.some((r) => r.notes) && (
        <p className="mt-3 text-xs text-ink-3">Roast notes are on each roast’s label page.</p>
      )}
    </>
  );
}
