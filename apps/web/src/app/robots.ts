import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.boldstoneinvestments.com';

export default function robots(): MetadataRoute.Robots {
  // Until launch, keep previews out of search results (see NEXT_PUBLIC_ALLOW_INDEXING in .env.example).
  if (process.env.NEXT_PUBLIC_ALLOW_INDEXING !== 'true') return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/checkout', '/order/', '/api/', '/account', '/admin'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
