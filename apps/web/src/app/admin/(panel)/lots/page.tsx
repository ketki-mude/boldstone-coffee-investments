import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminLotListItem, PROCESS_LABEL, SPECIES_LABEL, can } from '@boldstone/shared';
import { SectionTabs } from '@/components/admin/admin-nav';
import { Badge, Cell, Empty, PageHeader, Row, Table } from '@/components/admin/ui';
import { StatusChip, buttonClass } from '@/components/ui';
import { getStaff, staffGet } from '@/lib/server-api';
import { BagsLine } from './bags-line';

export const metadata: Metadata = { title: 'Green lots' };

export default async function LotsPage() {
  const [lots, staff] = await Promise.all([staffGet<AdminLotListItem[]>('/admin/lots'), getStaff()]);
  return (
    <>
      <SectionTabs group="wholesale" />
      <PageHeader title="Green lots">
        {staff && can(staff.roles, 'content') && (
          <Link href="/admin/lots/new" className={buttonClass('primary', 'md')}>
            Add a lot
          </Link>
        )}
      </PageHeader>
      <p className="-mt-2 mb-5 max-w-2xl text-sm text-ink-2">
        Green coffee for roasters, counted in bags. Bags sold to a buyer come off what’s left; at 0 the lot shows Sold out on the
        website.
      </p>

      {lots.length === 0 ? (
        <Empty>No lots yet. Add the first one.</Empty>
      ) : (
        <Table head={['Lot', 'Origin', 'Status', 'Bags']}>
          {lots.map((l) => (
            <Row key={l.code}>
              <Cell label="Lot">
                <Link href={`/admin/lots/${encodeURIComponent(l.code)}`} className="font-medium underline-offset-2 hover:underline">
                  {l.name}
                </Link>
                <span className="block font-mono text-xs text-ink-3">{l.code}</span>
                {l.isSample && <Badge className="mt-1 border-dashed border-ink-3/60 bg-transparent text-ink-3">Sample</Badge>}
              </Cell>
              <Cell label="Origin" className="text-ink-2">
                {l.regionName}
                <span className="block text-sm text-ink-3">
                  {SPECIES_LABEL[l.species]} · {PROCESS_LABEL[l.process]}
                </span>
              </Cell>
              <Cell label="Status">
                <StatusChip status={l.status} />
              </Cell>
              <Cell label="Bags" className="md:w-72">
                <BagsLine lot={l} />
              </Cell>
            </Row>
          ))}
        </Table>
      )}
    </>
  );
}
