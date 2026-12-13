import type { Metadata } from 'next';
import type { BrewMethod } from '@boldstone/shared';
import { CoffeeFinder } from '@/components/coffee-finder';
import { ShopGrid } from '@/components/shop-grid';
import { getProducts } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Shop Coffee',
  description:
    'Ugandan coffee, roasted every week in Melbourne and delivered across Australia. Whole beans or ground, one-off bags or subscriptions.',
};

const BREWS = ['espresso', 'moka-pot', 'filter', 'french-press', 'milk-drinks'];

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ brew?: string }> }) {
  const [{ brew }, products] = await Promise.all([searchParams, getProducts()]);
  const initialBrew = brew && BREWS.includes(brew) ? (brew as BrewMethod) : undefined;

  return (
    <>
      <section className="container-x pb-6 pt-8 lg:pb-8 lg:pt-12">
        <h1 className="text-[2.4rem] leading-[1] sm:text-[3.4rem]">Shop Coffee</h1>
        <p className="mt-3 text-ink-2">Roasted every week in Melbourne, Australia. Whole bean or ground – subscribe to any coffee and save 10%.</p>
      </section>

      <section className="container-x pb-16">
        <ShopGrid products={products} initialBrew={initialBrew} />
      </section>

      <section className="container-x pb-20">
        <CoffeeFinder products={products} />
      </section>
    </>
  );
}
