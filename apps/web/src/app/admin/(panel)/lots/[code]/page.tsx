import type { Metadata } from 'next';
import Link from 'next/link';
import type { AdminLot } from '@boldstone/shared';
import { PageHeader } from '@/components/admin/ui';
import { StatusChip } from '@/components/ui';
import { getFarms, getRegions } from '@/lib/data';
import { staffGet } from '@/lib/server-api';
import { AllocationsPanel } from '../allocations-panel';
import { LotForm } from '../lot-form';

export const metadata: Metadata = { title: 'Green lot' };

export default async function EditLotPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [lot, regions, farms] = await Promise.all([
    staffGet<AdminLot>(`/admin/lots/${encodeURIComponent(decodeURIComponent(code))}`),
    getRegions(),
    getFarms(),
  ]);
  return (
    <>
      <PageHeader title={lot.name} eyebrow={lot.code} back={{ href: '/admin/lots', label: 'Green lots' }}>
        <StatusChip status={lot.status} />
        <Link href={`/green-coffee/${encodeURIComponent(lot.code)}`} className="text-sm underline" target="_blank">
          View on website ↗
        </Link>
      </PageHeader>
      <div className="space-y-6">
        <AllocationsPanel lot={lot} />
        <LotForm code={lot.code} initial={lot.input} regions={regions} farms={farms} />
      </div>
    </>
  );
}
