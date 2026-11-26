import { cartLineKey, type CartLine, type Product } from '@boldstone/shared';

/**
 * Pure checkout rules — no database, no framework. Easy to unit-test and reusable by
 * future AI agents ("can this cart be ordered?") without going through HTTP.
 */

export interface StockShortfall {
  sku: string;
  productName: string;
  weightGrams: number;
  requested: number;
  available: number;
}

/** Check every line against the catalog. Returns human-readable problems (empty = OK). */
export function validateLines(lines: CartLine[], products: Product[]): string[] {
  const problems: string[] = [];
  for (const line of lines) {
    const product = products.find((p) => p.variants.some((v) => v.sku === line.sku));
    if (!product) {
      problems.push(`"${line.sku}" is not on sale any more.`);
      continue;
    }
    if (product.slug !== line.productSlug) {
      problems.push(`"${line.sku}" does not belong to "${line.productSlug}".`);
    }
    if (!product.grinds.includes(line.grind)) {
      problems.push(`${product.name} is not available as "${line.grind}".`);
    }
    if (line.purchase === 'subscription' && !line.frequency) {
      problems.push(`Choose how often you want ${product.name} delivered.`);
    }
  }
  return problems;
}

/**
 * Normalise what the browser sent: drop a stray frequency on one-time lines, recompute keys,
 * and merge duplicate lines so stock checks and pricing see one line per item.
 */
export function normaliseLines(lines: CartLine[]): CartLine[] {
  const merged = new Map<string, CartLine>();
  for (const raw of lines) {
    const line: CartLine = {
      ...raw,
      frequency: raw.purchase === 'subscription' ? raw.frequency : undefined,
    };
    line.key = cartLineKey(line);
    const existing = merged.get(line.key);
    if (existing) existing.quantity += line.quantity;
    else merged.set(line.key, { ...line });
  }
  return [...merged.values()];
}

/** Total units requested per SKU (several lines can share a SKU, e.g. two grinds). */
export function quantitiesBySku(lines: CartLine[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const l of lines) out.set(l.sku, (out.get(l.sku) ?? 0) + l.quantity);
  return out;
}

export function findShortfalls(lines: CartLine[], products: Product[], availableBySku: Map<string, number>): StockShortfall[] {
  const shortfalls: StockShortfall[] = [];
  for (const [sku, requested] of quantitiesBySku(lines)) {
    const available = availableBySku.get(sku) ?? 0;
    if (requested <= available) continue;
    const product = products.find((p) => p.variants.some((v) => v.sku === sku));
    const variant = product?.variants.find((v) => v.sku === sku);
    shortfalls.push({
      sku,
      productName: product?.name ?? sku,
      weightGrams: variant?.weightGrams ?? 0,
      requested,
      available: Math.max(0, available),
    });
  }
  return shortfalls;
}

export function describeShortfall(s: StockShortfall): string {
  const size = s.weightGrams >= 1000 ? `${s.weightGrams / 1000} kg` : `${s.weightGrams} g`;
  if (s.available === 0) return `${s.productName} ${size} is sold out right now.`;
  return `Only ${s.available} × ${s.productName} ${size} left (you asked for ${s.requested}).`;
}
