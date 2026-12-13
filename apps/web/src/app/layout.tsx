import type { Metadata, Viewport } from 'next';
import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import { company } from '@boldstone/shared';
import { CartDrawer } from '@/components/cart-drawer';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { CartProvider } from '@/lib/cart';
import { getProducts } from '@/lib/data';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  axes: ['SOFT', 'WONK', 'opsz'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-sans',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.boldstoneinvestments.com';

/** Previews (Vercel links, staging) stay out of search engines until launch flips this on. */
const ALLOW_INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  robots: ALLOW_INDEXING ? undefined : { index: false, follow: false },
  title: {
    default: 'Boldstone Coffee — Grown in Uganda, roasted in Melbourne',
    template: '%s · Boldstone',
  },
  description:
    'Ugandan coffee from Kyenjojo and Fort Portal, roasted every week in Melbourne and delivered across Australia. Every bag traced back to the farm it came from.',
  openGraph: {
    type: 'website',
    siteName: 'Boldstone',
    locale: 'en_AU',
  },
  twitter: { card: 'summary_large_image' },
  other: { 'theme-color': '#0f2620' },
  applicationName: company.name,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f4efe6',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const products = await getProducts();
  return (
    <html lang="en" className={`${fraunces.variable} ${plexSans.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[70] rounded-[3px] bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <CartProvider products={products}>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
