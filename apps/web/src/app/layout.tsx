import type { Metadata, Viewport } from 'next';
import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import { company } from '@boldstone/shared';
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

/** Previews and the server before launch stay out of search engines until ALLOW_INDEXING flips this on. */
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The shop's header, footer and cart live in app/(shop)/layout.tsx; the admin has its own layout.
  return (
    <html lang="en" className={`${fraunces.variable} ${plexSans.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
