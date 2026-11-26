import type {
  BrewMethod,
  FarmType,
  Grind,
  LotStatus,
  PaymentMethod,
  Process,
  RoastLevel,
  Species,
  SubscriptionFrequency,
} from './types';

/** Human-readable names for enum values, used across web, API emails and admin. */

export const SPECIES_LABEL: Record<Species, string> = {
  arabica: 'Arabica',
  robusta: 'Robusta',
};

export const PROCESS_LABEL: Record<Process, string> = {
  washed: 'Washed',
  natural: 'Natural',
  honey: 'Honey',
};

export const ROAST_LABEL: Record<RoastLevel, string> = {
  light: 'Light roast',
  medium: 'Medium roast',
  'medium-dark': 'Medium-dark roast',
  dark: 'Dark roast',
};

/** 0–1 position on a light→dark scale, for roast meters. */
export const ROAST_POSITION: Record<RoastLevel, number> = {
  light: 0.18,
  medium: 0.45,
  'medium-dark': 0.66,
  dark: 0.88,
};

export const GRIND_LABEL: Record<Grind, string> = {
  'whole-bean': 'Whole bean',
  espresso: 'Espresso (fine)',
  'moka-pot': 'Moka pot (fine–medium)',
  filter: 'Filter / pour-over (medium)',
  'french-press': 'French press (coarse)',
};

export const BREW_LABEL: Record<BrewMethod, string> = {
  espresso: 'Espresso',
  'moka-pot': 'Moka pot',
  filter: 'Filter',
  'french-press': 'French press',
  'milk-drinks': 'With milk',
};

export const LOT_STATUS_LABEL: Record<LotStatus, string> = {
  available: 'Available',
  'pre-shipment': 'Pre-shipment sample',
  reserved: 'Reserved',
  contracted: 'Contracted',
  'sold-out': 'Sold out',
};

export const FARM_TYPE_LABEL: Record<FarmType, string> = {
  estate: 'Estate',
  'smallholder-network': 'Smallholder network',
  cooperative: 'Co-operative',
};

export const FREQUENCY_LABEL: Record<SubscriptionFrequency, string> = {
  'every-2-weeks': 'Every 2 weeks',
  monthly: 'Every month',
  'every-2-months': 'Every 2 months',
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  'mtn-momo': 'MTN Mobile Money',
  'airtel-money': 'Airtel Money',
  card: 'Visa / Mastercard',
  'cash-on-delivery': 'Pay on delivery',
};
