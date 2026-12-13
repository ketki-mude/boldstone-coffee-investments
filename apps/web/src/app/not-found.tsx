import { ShopChrome } from '@/components/shop-chrome';
import { LinkButton } from '@/components/ui';

export default function NotFound() {
  return (
    <ShopChrome>
    <section className="container-x flex min-h-[60vh] flex-col justify-center py-24">
      <p className="font-mono text-sm text-ink-3">404</p>
      <h1 className="mt-4 max-w-2xl text-[2.8rem] leading-[1] sm:text-[4rem]">This page has gone back to the farm.</h1>
      <p className="mt-5 max-w-md text-lg text-ink-2">The link may be old, or the coffee may have sold out. Try the shop or this season’s lots.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <LinkButton href="/shop" arrow>
          Shop coffee
        </LinkButton>
        <LinkButton href="/green-coffee" variant="secondary">
          Green coffee lots
        </LinkButton>
      </div>
    </section>
    </ShopChrome>
  );
}
