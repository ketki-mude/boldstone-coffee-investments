import type { Metadata } from 'next';
import type { AdminLotListItem } from '@boldstone/shared';
import { PageHeader } from '@/components/admin/ui';
import { getFarms, getRegions } from '@/lib/data';
import { staffGet } from '@/lib/server-api';
import { CoffeeForm } from '../coffee-form';

export const metadata: Metadata = { title: 'Add coffee' };

export default async function NewCoffeePage() {
  const [regions, farms, lots] = await Promise.all([getRegions(), getFarms(), staffGet<AdminLotListItem[]>('/admin/lots')]);
  return (
    <>
      <PageHeader title="Add coffee" back={{ href: '/admin/coffees', label: 'Coffees & stock' }} />
      <p className="-mt-2 mb-6 max-w-2xl text-ink-2">
        New coffees start hidden. Check the preview, add starting bags for each size, then switch on “Show on shop” when it’s ready.
      </p>
      <CoffeeForm id={null} regions={regions} farms={farms} lots={lots} />
    </>
  );
}
