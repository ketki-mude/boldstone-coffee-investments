import {
  farms as sampleFarms,
  lots as sampleLots,
  products as sampleProducts,
  regions as sampleRegions,
  traceRecords as sampleTrace,
  type Farm,
  type GreenLot,
  type Product,
  type Region,
  type TraceRecord,
} from '@boldstone/shared';

/**
 * Data access for server components.
 *
 * When API_URL is set, data comes from the Boldstone API (apps/api).
 * Otherwise the site runs on the built-in sample data from @boldstone/shared,
 * so it can be previewed and deployed before the backend is live.
 */

const API_URL = process.env.API_URL?.replace(/\/$/, '');

async function fromApi<T>(path: string, fallback: () => T): Promise<T> {
  if (!API_URL) return fallback();
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 60 } });
    if (res.status === 404) return fallback();
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`[data] API request failed for ${path}, using sample data:`, err);
    return fallback();
  }
}

export const getProducts = () => fromApi<Product[]>('/products', () => sampleProducts);

export const getProduct = (slug: string) =>
  fromApi<Product | null>(`/products/${encodeURIComponent(slug)}`, () => sampleProducts.find((p) => p.slug === slug) ?? null);

export const getLots = () => fromApi<GreenLot[]>('/lots', () => sampleLots);

export const getLot = (code: string) =>
  fromApi<GreenLot | null>(`/lots/${encodeURIComponent(code)}`, () => sampleLots.find((l) => l.code === code) ?? null);

export const getRegions = () => fromApi<Region[]>('/regions', () => sampleRegions);

export const getFarms = () => fromApi<Farm[]>('/farms', () => sampleFarms);

export const getTrace = (code: string) =>
  fromApi<TraceRecord | null>(
    `/trace/${encodeURIComponent(code)}`,
    () => sampleTrace.find((t) => t.code.toLowerCase() === code.toLowerCase()) ?? null,
  );

export function isApiConnected() {
  return Boolean(API_URL);
}

/** Static-generation helpers use the sample catalogue for route lists. */
export const sampleProductSlugs = () => sampleProducts.map((p) => p.slug);
export const sampleLotCodes = () => sampleLots.map((l) => l.code);
export const sampleTraceCodes = () => sampleTrace.map((t) => t.code);
