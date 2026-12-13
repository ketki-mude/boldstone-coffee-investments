import { BadRequestException } from '@nestjs/common';
import {
  type AustralianState,
  type BrewMethod,
  type DeliveryAddress,
  type FarmType,
  type Grind,
  type LotInput,
  type Process,
  type ProductInput,
  type RoastLevel,
  type Species,
  type SubscriptionAction,
  type SubscriptionFrequency,
  isAustralianPostcode,
} from '@boldstone/shared';

/**
 * Form bodies with nested parts (coffees, lots, addresses, subscription changes) are checked here
 * field by field: unknown fields are dropped, enums must match, and problems come back in plain English.
 */

type Raw = Record<string, unknown>;

const SPECIES: Species[] = ['arabica', 'robusta'];
const PROCESSES: Process[] = ['washed', 'natural', 'honey'];
const ROASTS: RoastLevel[] = ['light', 'medium', 'medium-dark', 'dark'];
const BREWS: BrewMethod[] = ['espresso', 'moka-pot', 'filter', 'french-press', 'milk-drinks'];
const FARM_TYPES: FarmType[] = ['estate', 'smallholder-network', 'cooperative'];
const GRINDS: Grind[] = ['whole-bean', 'ground'];
const FREQUENCIES: SubscriptionFrequency[] = ['every-2-weeks', 'monthly', 'every-2-months'];
const STATES: AustralianState[] = ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'];
const HEX = /^#[0-9a-fA-F]{6}$/;

function obj(v: unknown, what: string): Raw {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new BadRequestException(`${what} is missing.`);
  return v as Raw;
}
function str(v: unknown, max = 2000): string {
  return typeof v === 'string' ? v.slice(0, max) : '';
}
function optStr(v: unknown, max = 200): string | undefined {
  const s = str(v, max).trim();
  return s ? s : undefined;
}
function num(v: unknown): number | undefined {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
}
function strList(v: unknown, max = 20): string[] {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : [];
  return list
    .filter((x): x is string => typeof x === 'string')
    .map((x) => x.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, max);
}
function oneOf<T extends string>(v: unknown, allowed: T[], what: string): T {
  if (typeof v === 'string' && (allowed as string[]).includes(v)) return v as T;
  throw new BadRequestException(`Pick a ${what}.`);
}
function listOf<T extends string>(v: unknown, allowed: T[]): T[] {
  return [...new Set(strList(v).filter((x): x is T => (allowed as string[]).includes(x)))];
}

export function parseProductInput(body: unknown): ProductInput {
  const b = obj(body, 'The coffee');
  const profile = obj(b.profile, 'Taste');
  const label = obj(b.label, 'Bag colours');
  const variants = Array.isArray(b.variants) ? b.variants : [];
  const colour = (v: unknown) => {
    const s = str(v, 7);
    if (!HEX.test(s)) throw new BadRequestException('Pick the bag colours.');
    return s;
  };
  return {
    name: str(b.name, 80).trim(),
    tagline: str(b.tagline, 140).trim(),
    description: str(b.description, 2000).trim(),
    species: listOf(b.species, SPECIES),
    process: oneOf(b.process, PROCESSES, 'process'),
    roastLevel: oneOf(b.roastLevel, ROASTS, 'roast level'),
    regionId: str(b.regionId, 60),
    ...(optStr(b.farmId, 60) ? { farmId: optStr(b.farmId, 60)! } : {}),
    ...(optStr(b.lotCode, 40) ? { lotCode: optStr(b.lotCode, 40)! } : {}),
    varieties: strList(b.varieties),
    tastingNotes: strList(b.tastingNotes, 6),
    // 1–5 is checked by the service, which explains what's wrong.
    profile: {
      acidity: num(profile.acidity) ?? 0,
      body: num(profile.body) ?? 0,
      sweetness: num(profile.sweetness) ?? 0,
      intensity: num(profile.intensity) ?? 0,
    } as ProductInput['profile'],
    bestFor: listOf(b.bestFor, BREWS),
    label: { base: colour(label.base), ink: colour(label.ink), accent: colour(label.accent) },
    isActive: b.isActive === true,
    variants: variants.slice(0, 3).map((raw) => {
      const v = obj(raw, 'A size');
      const weight = num(v.weightGrams);
      if (weight !== 250 && weight !== 500 && weight !== 1000) throw new BadRequestException('Sizes are 250 g, 500 g or 1 kg.');
      const lowStockAt = num(v.lowStockAt);
      const initialStock = num(v.initialStock);
      return {
        ...(optStr(v.id, 40) ? { id: optStr(v.id, 40)! } : {}),
        weightGrams: weight,
        price: Math.round(num(v.price) ?? 0),
        isActive: v.isActive !== false,
        ...(initialStock !== undefined ? { initialStock: Math.round(initialStock) } : {}),
        ...(lowStockAt !== undefined ? { lowStockAt: Math.max(0, Math.round(lowStockAt)) } : {}),
      };
    }),
  };
}

export function parseLotInput(body: unknown): LotInput {
  const b = obj(body, 'The lot');
  const altitudeMin = num(b.altitudeMin);
  const altitudeMax = num(b.altitudeMax);
  const cupScore = num(b.cupScore);
  const moisturePct = num(b.moisturePct);
  const pricePerKg = num(b.pricePerKg);
  const status = oneOf(b.status, ['available', 'pre-shipment', 'reserved', 'contracted'] as const as unknown as LotInput['status'][], 'status');
  return {
    code: str(b.code, 40).trim().toUpperCase(),
    name: str(b.name, 80).trim(),
    species: oneOf(b.species, SPECIES, 'species'),
    process: oneOf(b.process, PROCESSES, 'process'),
    producerType: oneOf(b.producerType, FARM_TYPES, 'producer type'),
    varieties: strList(b.varieties),
    grade: str(b.grade, 60).trim(),
    regionId: str(b.regionId, 60),
    ...(optStr(b.farmId, 60) ? { farmId: optStr(b.farmId, 60)! } : {}),
    harvestSeason: str(b.harvestSeason, 60).trim(),
    harvestMonths: str(b.harvestMonths, 60).trim(),
    bagKg: Math.round(num(b.bagKg) ?? 0),
    bagType: str(b.bagType, 80).trim(),
    bagsTotal: Math.round(num(b.bagsTotal) ?? 0),
    minBags: Math.round(num(b.minBags) ?? 1),
    warehouse: str(b.warehouse, 120).trim(),
    incoterms: strList(b.incoterms, 6),
    shipmentWindow: str(b.shipmentWindow, 80).trim(),
    priceType: b.priceType === 'indicative' ? 'indicative' : 'on-request',
    ...(pricePerKg !== undefined ? { pricePerKg: Math.round(pricePerKg) } : {}),
    ...(optStr(b.priceBasis, 80) ? { priceBasis: optStr(b.priceBasis, 80)! } : {}),
    ...(cupScore !== undefined ? { cupScore } : {}),
    cupNotes: strList(b.cupNotes, 8),
    ...(moisturePct !== undefined ? { moisturePct } : {}),
    ...(optStr(b.screen, 40) ? { screen: optStr(b.screen, 40)! } : {}),
    ...(altitudeMin !== undefined ? { altitudeMin: Math.round(altitudeMin) } : {}),
    ...(altitudeMax !== undefined ? { altitudeMax: Math.round(altitudeMax) } : {}),
    summary: str(b.summary, 1200).trim(),
    status,
  };
}

export function parseAddress(body: unknown): DeliveryAddress {
  const b = obj(body, 'The address');
  const line1 = str(b.line1, 200).trim();
  const suburb = str(b.suburb, 80).trim();
  const postcode = str(b.postcode, 4).trim();
  const state = oneOf(b.state, STATES, 'state');
  if (line1.length < 3) throw new BadRequestException('Enter the street address.');
  if (suburb.length < 2) throw new BadRequestException('Enter the suburb.');
  if (!isAustralianPostcode(postcode)) throw new BadRequestException('Postcode is 4 digits.');
  const directions = optStr(b.directions, 300);
  return { line1, suburb, state, postcode, ...(directions ? { directions } : {}) };
}

export function parseSubscriptionAction(body: unknown): SubscriptionAction {
  const b = obj(body, 'The change');
  switch (b.action) {
    case 'pause':
    case 'cancel':
    case 'skip':
      return { action: b.action };
    case 'resume': {
      const next = optStr(b.nextChargeOn, 10);
      return { action: 'resume', ...(next ? { nextChargeOn: next } : {}) };
    }
    case 'change-date':
      return { action: 'change-date', nextChargeOn: str(b.nextChargeOn, 10) };
    case 'change-item': {
      const quantity = num(b.quantity);
      return {
        action: 'change-item',
        ...(optStr(b.sku, 40) ? { sku: optStr(b.sku, 40)! } : {}),
        ...(b.grind ? { grind: oneOf(b.grind, GRINDS, 'grind') } : {}),
        ...(quantity !== undefined ? { quantity: Math.round(quantity) } : {}),
        ...(b.frequency ? { frequency: oneOf(b.frequency, FREQUENCIES, 'frequency') } : {}),
      };
    }
    case 'change-address':
      return { action: 'change-address', address: parseAddress(b.address) };
    default:
      throw new BadRequestException('Unknown change.');
  }
}
