import type { Metadata } from 'next';
import type { BrewMethod } from '@boldstone/shared';
import { CoffeeFinder } from '@/components/coffee-finder';
import { IconCalendar, IconLeaf, IconTruck } from '@/components/icons';
import { ShopGrid } from '@/components/shop-grid';
import { getProducts } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Shop coffee',
  description: 'Roasted coffee beans and ground coffee from Western Uganda, roasted in Fort Portal. One-off bags or monthly subscriptions.',
};

const BREWS = ['espresso', 'moka-pot', 'filter', 'french-press', 'milk-drinks'];

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ brew?: string }> }) {
  const [{ brew }, products] = await Promise.all([searchParams, getProducts()]);
  const initialBrew = brew && BREWS.includes(brew) ? (brew as BrewMethod) : undefined;

  return (
    <>
      <section className="container-x pb-10 pt-10 lg:pb-14 lg:pt-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow text-ink-3">Shop · Roasted coffee</p>
            <h1 className="mt-4 text-[2.8rem] leading-[0.98] sm:text-[4rem] lg:text-[4.6rem]">
              Roasted in Fort Portal, <span className="text-ink-3">ground for the way you brew.</span>
            </h1>
          </div>
          <ul className="grid gap-4 text-sm text-ink-2 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1 lg:pl-10">
            <li className="flex items-center gap-3">
              <IconLeaf size={18} className="shrink-0 text-leaf" /> Roasted in small batches every week
            </li>
            <li className="flex items-center gap-3">
              <IconTruck size={18} className="shrink-0 text-leaf" /> Delivered across Uganda in 1–4 days
            </li>
            <li className="flex items-center gap-3">
              <IconCalendar size={18} className="shrink-0 text-leaf" /> Subscribe and save 10% on every bag
            </li>
          </ul>
        </div>
      </section>

      <section className="container-x pb-20">
        <ShopGrid products={products} initialBrew={initialBrew} />
      </section>

      <section className="container-x pb-24">
        <CoffeeFinder products={products} />
      </section>
    </>
  );
}
