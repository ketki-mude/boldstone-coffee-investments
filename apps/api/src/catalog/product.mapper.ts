import type {
  BagLabel,
  BrewMethod,
  Grind,
  Process,
  Product,
  ProductVariant,
  RoastLevel,
  Species,
  TasteProfile,
} from '@boldstone/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { fromDb, fromDbList } from '../common/enum-map.js';

export type ProductWithVariants = Prisma.ProductGetPayload<{ include: { variants: true } }>;

/** DB product → shared `Product`. Stock comes from the inventory ledger, keyed by variant id. */
export function toSharedProduct(p: ProductWithVariants, stockByVariantId: Map<string, number>): Product {
  const variants: ProductVariant[] = p.variants
    .filter((v) => v.isActive)
    .sort((a, b) => a.weightGrams - b.weightGrams)
    .map((v) => ({
      sku: v.sku,
      weightGrams: v.weightGrams as ProductVariant['weightGrams'],
      price: { amount: v.priceAmount, currency: v.currency },
      stock: Math.max(0, stockByVariantId.get(v.id) ?? 0),
    }));

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
    species: p.species as Species[],
    ...(p.composition ? { composition: p.composition as unknown as Product['composition'] } : {}),
    process: p.process as Process,
    roastLevel: fromDb<RoastLevel>(p.roastLevel),
    regionId: p.regionId,
    ...(p.farmId ? { farmId: p.farmId } : {}),
    ...(p.lotCode ? { lotCode: p.lotCode } : {}),
    varieties: p.varieties,
    ...(p.altitudeMin != null && p.altitudeMax != null ? { altitudeM: [p.altitudeMin, p.altitudeMax] as [number, number] } : {}),
    tastingNotes: p.tastingNotes,
    profile: p.profile as unknown as TasteProfile,
    bestFor: fromDbList<BrewMethod>(p.bestFor),
    grinds: fromDbList<Grind>(p.grinds),
    variants,
    subscriptionDiscountPct: p.subscriptionDiscountPct,
    label: p.label as unknown as BagLabel,
    ...(p.sampleTraceCode ? { sampleTraceCode: p.sampleTraceCode } : {}),
    badges: p.badges,
    isSample: p.isSample,
  };
}
