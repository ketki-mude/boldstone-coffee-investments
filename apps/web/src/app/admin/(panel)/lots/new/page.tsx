import type { Metadata } from 'next';
import { PageHeader } from '@/components/admin/ui';
import { getFarms, getRegions } from '@/lib/data';
import { LotForm } from '../lot-form';

export const metadata: Metadata = { title: 'Add lot' };

export default async function NewLotPage() {
  const [regions, farms] = await Promise.all([getRegions(), getFarms()]);
  return (
    <>
      <PageHeader title="Add a lot" back={{ href: '/admin/lots', label: 'Green lots' }} />
      <p className="-mt-2 mb-6 max-w-2xl text-ink-2">
        Fill in the code and origin, the bags, where it’s stored and a short summary for buyers. The quality report can wait until the
        cupping results are in.
      </p>
      <LotForm code={null} regions={regions} farms={farms} />
    </>
  );
}
