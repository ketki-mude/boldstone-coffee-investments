import type { MetadataRoute } from 'next';
import { lots, products } from '@boldstone/shared';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.boldstoneinvestments.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const fixed = ['', '/shop', '/subscriptions', '/business', '/wholesale', '/green-coffee', '/origins', '/about', '/contact', '/trace', '/privacy', '/terms'];
  return [
    ...fixed.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, priority: p === '' ? 1 : 0.8 })),
    ...products.map((p) => ({ url: `${SITE_URL}/shop/${p.slug}`, lastModified: now, priority: 0.9 })),
    ...lots.map((l) => ({ url: `${SITE_URL}/green-coffee/${l.code}`, lastModified: now, priority: 0.7 })),
  ];
}
