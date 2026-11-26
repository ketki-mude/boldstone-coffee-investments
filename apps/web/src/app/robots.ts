import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.boldstoneinvestments.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/checkout', '/order/', '/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
