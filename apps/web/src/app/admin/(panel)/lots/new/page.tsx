import type { Metadata } from 'next';
import { PageHeader } from '@/components/admin/ui';
import { getFarms, getRegions } from '@/lib/data';
import { LotForm } from '../lot-form';

export const metadata: Metadata = { title: 'Add lot' };

export default async function NewLotPage() {
  const [regions, farms] = await Promise.all([getRegions(), getFarms()]);
  return (
    <>
      <PageHeader title="Add lot" back={{ href: '/admin/lots', label: 'Green lots' }} />
      <p className="-mt-2 mb-6 max-w-2xl text-ink-2">
        Only the code, origin, bags, warehouse and a short summary are needed now. Add the cupping details when the report is in.
      </p>
      <LotForm code={null} regions={regions} farms={farms} />
    </>
  );
}
