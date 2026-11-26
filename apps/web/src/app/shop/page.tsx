import type { Metadata } from 'next';
import type { BrewMethod } from '@boldstone/shared';
import { CoffeeFinder } from '@/components/coffee-finder';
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
      <section className="container-x pb-6 pt-8 lg:pb-8 lg:pt-12">
        <h1 className="text-[2.4rem] leading-[1] sm:text-[3.4rem]">Shop coffee</h1>
        <p className="mt-3 text-ink-2">Roasted every week in Fort Portal. Whole bean or ground — subscribe to any coffee and save 10%.</p>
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
