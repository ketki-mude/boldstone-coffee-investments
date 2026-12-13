/**
 * Boldstone domain types — shared by the website (apps/web), the API (apps/api)
 * and the back office (apps/admin).
 *
 * The traceability spine:  Region → Farm → GreenLot → RoastBatch → Product bag (TraceRecord)
 */

/* ───────────────────────────── Money ───────────────────────────── */

export type Currency = 'AUD' | 'USD' | 'UGX';

/** Money is always stored as an integer in the currency's minor unit:
 *  cents for AUD and USD. UGX (legacy Uganda prices) has no minor unit. */
export interface Money {
  amount: number;
  currency: Currency;
}

/* ─────────────────────────── Origins ─────────────────────────── */

export type Species = 'arabica' | 'robusta';
export type Process = 'washed' | 'natural' | 'honey';

export interface Region {
  id: string;
  name: string;
  district: string;
  /** Decimal degrees (WGS84). */
  lat: number;
  lon: number;
  altitudeM: [number, number];
  species: Species[];
  summary: string;
}

export type FarmType = 'estate' | 'smallholder-network' | 'cooperative';

export interface Farm {
  id: string;
  name: string;
  type: FarmType;
  regionId: string;
  lat: number;
  lon: number;
  /** Total coffee area in acres. Unset until the team confirms it. */
  acres?: number;
  /** Unset until the team confirms it. */
  altitudeM?: [number, number];
  /** Number of growers. Unset until the team confirms it. */
  producers?: number;
  /** The family or group who farm it, e.g. "Muhereza Patrick & Family". */
  grownBy?: string;
  species: Species[];
  shadeTrees: string[];
  practices: string[];
  summary: string;
  story: string;
  isSample: boolean;
}

/* ─────────────────────── B2C: roasted coffee ─────────────────────── */

export type RoastLevel = 'light' | 'medium' | 'medium-dark' | 'dark';

/** Every coffee comes as whole roasted beans or ground. */
export type Grind = 'whole-bean' | 'ground';

export type BrewMethod = 'espresso' | 'moka-pot' | 'filter' | 'french-press' | 'milk-drinks';

/** 1 (low) – 5 (high) */
export type Scale = 1 | 2 | 3 | 4 | 5;

export interface TasteProfile {
  acidity: Scale;
  body: Scale;
  sweetness: Scale;
  intensity: Scale;
}

export interface ProductVariant {
  sku: string;
  weightGrams: 250 | 500 | 1000;
  price: Money;
  /** Units ready to ship (finished stock). */
  stock: number;
}

/** Colours used to render the product's bag label. */
export interface BagLabel {
  /** Main label colour. */
  base: string;
  /** Text / accent colour on the label. */
  ink: string;
  /** Small accent band. */
  accent: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  /** One short line used on cards. */
  tagline: string;
  description: string;
  species: Species[];
  /** For blends: share of each component, adds up to 100. */
  composition?: { species: Species; percent: number }[];
  process: Process;
  roastLevel: RoastLevel;
  regionId: string;
  farmId?: string;
  /** Green lot this coffee is roasted from, when known. */
  lotCode?: string;
  varieties: string[];
  /** Unset until the team confirms it. */
  altitudeM?: [number, number];
  tastingNotes: string[];
  profile: TasteProfile;
  bestFor: BrewMethod[];
  grinds: Grind[];
  variants: ProductVariant[];
  /** % off when bought as a subscription. */
  subscriptionDiscountPct: number;
  label: BagLabel;
  /** A trace code printed on current bags (for the "trace your bag" demo). */
  sampleTraceCode?: string;
  badges: string[];
  isSample: boolean;
}

/* ─────────────────────── B2B: green coffee lots ─────────────────────── */

export type LotStatus = 'available' | 'pre-shipment' | 'reserved' | 'contracted' | 'sold-out';

export type PriceIndication =
  | { type: 'on-request' }
  | { type: 'indicative'; perKg: Money; basis: string };

export interface CuppingScores {
  fragrance: number;
  flavor: number;
  aftertaste: number;
  acidity: number;
  body: number;
  balance: number;
  overall: number;
}

export interface GreenLot {
  code: string;
  name: string;
  species: Species;
  process: Process;
  varieties: string[];
  grade: string;
  regionId: string;
  farmId?: string;
  producerType: FarmType;
  altitudeM: [number, number];
  harvestSeason: string;
  harvestMonths: string;
  /** Total cup score on a 100-point scale. */
  cupScore: number;
  cupping: CuppingScores;
  cupNotes: string[];
  moisturePct: number;
  waterActivity: number;
  screen: string;
  defects: string;
  density: number;
  bagKg: number;
  bagType: string;
  bagsTotal: number;
  bagsAvailable: number;
  /** Minimum order, in bags. */
  minBags: number;
  warehouse: string;
  incoterms: string[];
  shipmentWindow: string;
  price: PriceIndication;
  certifications: string[];
  eudr: {
    /** Plots mapped with GPS polygons. */
    plotsMapped: number;
    plotsTotal: number;
    deforestationCheck: 'passed' | 'pending';
  };
  summary: string;
  status: LotStatus;
  isSample: boolean;
}

/* ─────────────────────────── Traceability ─────────────────────────── */

export interface TraceEvent {
  date: string; // ISO date
  stage: 'harvest' | 'processing' | 'drying' | 'milling' | 'roasting' | 'packing';
  title: string;
  place: string;
  detail: string;
}

export interface TraceRecord {
  code: string;
  productSlug: string;
  lotCode: string;
  farmId: string;
  roastBatch: string;
  roastedOn: string;
  bestBefore: string;
  weightGrams: number;
  events: TraceEvent[];
  isSample: boolean;
}

/* ─────────────────────────── Cart & checkout ─────────────────────────── */

export type PurchaseType = 'one-time' | 'subscription';

export type SubscriptionFrequency = 'every-2-weeks' | 'monthly' | 'every-2-months';

export interface CartLine {
  /** Unique per (sku, grind, purchase type, frequency). */
  key: string;
  productSlug: string;
  sku: string;
  grind: Grind;
  quantity: number;
  purchase: PurchaseType;
  frequency?: SubscriptionFrequency;
}

export type DeliveryZoneId = 'australia';

export interface DeliveryZone {
  id: DeliveryZoneId;
  name: string;
  detail: string;
  eta: string;
  fee: Money;
}

/** Card covers Visa, Mastercard, Amex, Apple Pay and Google Pay (all through Stripe). */
export type PaymentMethod = 'card';

export type AustralianState = 'NSW' | 'VIC' | 'QLD' | 'WA' | 'SA' | 'TAS' | 'ACT' | 'NT';

export interface CheckoutRequest {
  lines: CartLine[];
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  delivery: {
    zone: DeliveryZoneId;
    /** Street address, e.g. "12 Smith Street, Unit 4". */
    line1: string;
    suburb: string;
    state: AustralianState;
    postcode: string;
    /** Delivery notes for the courier. */
    directions?: string;
  };
  payment: PaymentMethod;
  giftMessage?: string;
  /** Set when the buyer ticks “This is a business purchase”. */
  business?: BusinessPurchase;
}

export interface BusinessPurchase {
  companyName: string;
  /** Australian Business Number (11 digits). */
  abn?: string;
  /** Buyer needs a tax invoice for their books. */
  invoice: boolean;
}

export type OrderStatus =
  | 'awaiting-payment'
  | 'paid'
  | 'roasting'
  | 'packed'
  | 'out-for-delivery'
  | 'delivered'
  | 'cancelled';

export interface OrderConfirmation {
  orderNumber: string;
  status: OrderStatus;
  subtotal: Money;
  deliveryFee: Money;
  discount: Money;
  total: Money;
  payment: PaymentMethod;
  /** Human-readable next step for the customer. */
  nextStep: string;
  /** Stripe PaymentIntent client secret: the browser uses it to show the card form. */
  paymentClientSecret?: string;
  /** Present when the order includes a subscription. */
  subscription?: {
    frequency: SubscriptionFrequency;
    nextChargeOn: string;
  };
}

/* ─────────────────────────── B2B inquiries ─────────────────────────── */

export type InquiryType = 'sample' | 'quote' | 'general' | 'wholesale';

/** Who applies for a wholesale (roasted coffee in bulk) account. */
export type WholesaleBusinessType = 'cafe' | 'hotel-restaurant' | 'office' | 'shop' | 'other';

export interface InquiryRequest {
  type: InquiryType;
  lotCodes: string[];
  company: string;
  contactName: string;
  email: string;
  phone?: string;
  country: string;
  roasterType?: 'specialty-roaster' | 'commercial-roaster' | 'importer' | 'other';
  /** Bags of 60 kg the buyer is interested in. */
  volumeBags?: number;
  /** Wholesale applications only. */
  businessType?: WholesaleBusinessType;
  /** Wholesale applications only: roasted coffee per month, in kg. */
  monthlyKg?: number;
  /** Wholesale applications only: town or district for delivery. */
  location?: string;
  message?: string;
}

export interface InquiryConfirmation {
  reference: string;
  receivedAt: string;
  nextStep: string;
}
