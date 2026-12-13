import { CartDrawer } from '@/components/cart-drawer';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { CartProvider } from '@/lib/cart';
import { getProducts } from '@/lib/data';
import { isApiConnected } from '@/lib/server-api';

/** Header, footer and cart around every shop page (and the 404 page). */
export async function ShopChrome({ children }: { children: React.ReactNode }) {
  const products = await getProducts();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[70] rounded-[3px] bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <CartProvider products={products}>
        <SiteHeader accounts={isApiConnected()} />
        <main id="main">{children}</main>
        <SiteFooter />
        <CartDrawer />
      </CartProvider>
    </>
  );
}
