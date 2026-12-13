import { dollars } from '../money';
import type { Product } from '../types';

/**
 * Legacy Coffee Estate is the first real coffee (from the manager's review, Dec 2026).
 * Its taste notes, roast level and altitude are still to come from Patrick.
 *
 * PLACEHOLDER: all AUD prices, and the other three coffees (isSample: true), until
 * Moses, Patrick and PM decide the blends and prices.
 */
export const products: Product[] = [
  {
    id: 'prd_kyenjojo_estate',
    slug: 'legacy-coffee-estate',
    name: 'Legacy Coffee Estate',
    tagline: 'Single-estate Robusta from Butiiti, Kyenjojo',
    description:
      'Grown by Muhereza Patrick and his family on the Legacy Coffee Farm in Butiiti, Kyenjojo. The cherries are hand-picked when they are red and dried whole in the cherry, then roasted in Melbourne.',
    species: ['robusta'],
    process: 'natural',
    // PLACEHOLDER until Patrick confirms the roast and taste.
    roastLevel: 'medium',
    regionId: 'kyenjojo',
    farmId: 'legacy-coffee-estate',
    lotCode: 'BSL-26-KYE-01',
    varieties: [],
    tastingNotes: [],
    profile: { acidity: 2, body: 5, sweetness: 3, intensity: 4 },
    bestFor: ['espresso', 'milk-drinks', 'moka-pot'],
    grinds: ['whole-bean', 'ground'],
    variants: [
      { sku: 'BS-KYE-250', weightGrams: 250, price: dollars(18), stock: 40 },
      { sku: 'BS-KYE-500', weightGrams: 500, price: dollars(32), stock: 22 },
      { sku: 'BS-KYE-1000', weightGrams: 1000, price: dollars(58), stock: 8 },
    ],
    subscriptionDiscountPct: 10,
    label: { base: '#14453A', ink: '#F4EEE3', accent: '#E0A43A' },
    sampleTraceCode: 'BSK-2611-0142',
    badges: ['Single estate'],
    isSample: false,
  },
  {
    id: 'prd_rwenzori_natural',
    slug: 'rwenzori-natural',
    name: 'Rwenzori Natural',
    tagline: 'High-mountain Arabica, dried in the cherry',
    description:
      'Arabica from family farms on the slopes of the Rwenzori mountains, 1,700 metres and up. Dried whole on raised beds in the traditional Ugandan way (Drugar), then roasted light to keep the fruit.',
    species: ['arabica'],
    process: 'natural',
    roastLevel: 'light',
    regionId: 'rwenzori',
    lotCode: 'BSL-26-RWZ-03',
    varieties: ['SL14', 'SL28', 'Nyasaland'],
    altitudeM: [1700, 2200],
    tastingNotes: ['Red berry', 'Cocoa nib', 'Panela'],
    profile: { acidity: 4, body: 3, sweetness: 4, intensity: 2 },
    bestFor: ['filter', 'french-press'],
    grinds: ['whole-bean', 'ground'],
    variants: [
      { sku: 'BS-RWZ-250', weightGrams: 250, price: dollars(22), stock: 18 },
      { sku: 'BS-RWZ-500', weightGrams: 500, price: dollars(40), stock: 5 },
      { sku: 'BS-RWZ-1000', weightGrams: 1000, price: dollars(72), stock: 0 },
    ],
    subscriptionDiscountPct: 10,
    label: { base: '#EFE4D2', ink: '#6E2216', accent: '#B5402E' },
    badges: ['Limited lot'],
    isSample: true,
  },
  {
    id: 'prd_tooro_house',
    slug: 'tooro-house-blend',
    name: 'Tooro House Blend',
    tagline: 'Arabica and Robusta, built for everyday cups',
    description:
      'Our everyday coffee. Rwenzori Arabica brings sweetness, Kyenjojo Robusta brings body and crema. It works in an espresso machine, a moka pot or a plain cup with milk and sugar.',
    species: ['arabica', 'robusta'],
    composition: [
      { species: 'arabica', percent: 60 },
      { species: 'robusta', percent: 40 },
    ],
    process: 'natural',
    roastLevel: 'medium-dark',
    regionId: 'kabarole',
    varieties: ['SL14', 'Nyasaland', 'Nganda'],
    altitudeM: [1280, 2000],
    tastingNotes: ['Milk chocolate', 'Toffee', 'Toasted hazelnut'],
    profile: { acidity: 2, body: 4, sweetness: 4, intensity: 3 },
    bestFor: ['espresso', 'milk-drinks', 'moka-pot'],
    grinds: ['whole-bean', 'ground'],
    variants: [
      { sku: 'BS-TOR-250', weightGrams: 250, price: dollars(17), stock: 60 },
      { sku: 'BS-TOR-500', weightGrams: 500, price: dollars(30), stock: 35 },
      { sku: 'BS-TOR-1000', weightGrams: 1000, price: dollars(54), stock: 14 },
    ],
    subscriptionDiscountPct: 10,
    label: { base: '#A8392A', ink: '#F7EFE3', accent: '#161C19' },
    badges: ['House blend'],
    isSample: true,
  },
  {
    id: 'prd_fort_portal_dark',
    slug: 'fort-portal-dark',
    name: 'Fort Portal Dark',
    tagline: 'A strong, low-acid dark roast',
    description:
      'A Robusta-led dark roast for people who like their coffee strong. Bittersweet cocoa and a smoky finish, with very little acidity. Excellent in a French press or a moka pot.',
    species: ['robusta', 'arabica'],
    composition: [
      { species: 'robusta', percent: 80 },
      { species: 'arabica', percent: 20 },
    ],
    process: 'natural',
    roastLevel: 'dark',
    regionId: 'kabarole',
    varieties: ['Nganda', 'Erecta', 'SL14'],
    altitudeM: [1250, 1700],
    tastingNotes: ['Bittersweet cocoa', 'Black treacle', 'Smoke'],
    profile: { acidity: 1, body: 5, sweetness: 2, intensity: 5 },
    bestFor: ['french-press', 'moka-pot', 'milk-drinks'],
    grinds: ['whole-bean', 'ground'],
    variants: [
      { sku: 'BS-FPD-250', weightGrams: 250, price: dollars(17), stock: 34 },
      { sku: 'BS-FPD-500', weightGrams: 500, price: dollars(30), stock: 20 },
      { sku: 'BS-FPD-1000', weightGrams: 1000, price: dollars(54), stock: 3 },
    ],
    subscriptionDiscountPct: 10,
    label: { base: '#161C19', ink: '#ECE3D3', accent: '#1E8A70' },
    badges: ['Low acidity'],
    isSample: true,
  },
];
