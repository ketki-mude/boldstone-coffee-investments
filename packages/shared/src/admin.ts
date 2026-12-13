import type {
  AustralianState,
  BagLabel,
  BrewMethod,
  FarmType,
  Grind,
  InquiryType,
  LotStatus,
  Money,
  OrderStatus,
  Process,
  RoastLevel,
  Species,
  SubscriptionFrequency,
  TasteProfile,
} from './types';

/* ───────────────────────── Staff, roles and permissions ───────────────────────── */

/** Roles from the owner. One person can hold several. */
export type StaffRole = 'OWNER' | 'ORDERS' | 'CONTENT' | 'VIEWER';

export const STAFF_ROLES: StaffRole[] = ['OWNER', 'ORDERS', 'CONTENT', 'VIEWER'];

export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  OWNER: 'Owner',
  ORDERS: 'Orders',
  CONTENT: 'Content',
  VIEWER: 'Viewer',
};

export const STAFF_ROLE_HELP: Record<StaffRole, string> = {
  OWNER: 'Everything, plus staff and roles',
  ORDERS: 'Send orders, refunds, subscriptions, customers, wholesale enquiries, bags in stock, roasts',
  CONTENT: 'Add and edit coffees and green lots, prices, show or hide on the shop',
  VIEWER: 'Sees everything, changes nothing',
};

/**
 * What a signed-in staff member may change. Reading needs any role.
 *   orders  — act on orders, roasts, subscriptions, customers, enquiries, stock, lot allocations
 *   content — add and edit coffees and lots, prices, show/hide
 *   export  — download CSV files (they hold customer details)
 *   staff   — add staff, change roles, reset passwords
 */
export type Permission = 'orders' | 'content' | 'export' | 'staff';

export const ROLE_PERMISSIONS: Record<StaffRole, Permission[]> = {
  OWNER: ['orders', 'content', 'export', 'staff'],
  ORDERS: ['orders', 'export'],
  CONTENT: ['content', 'export'],
  VIEWER: [],
};

export function can(roles: readonly StaffRole[], permission: Permission): boolean {
  return roles.some((r) => ROLE_PERMISSIONS[r].includes(permission));
}

export interface StaffMe {
  id: string;
  username: string;
  name: string;
  roles: StaffRole[];
}

export interface StaffMember extends StaffMe {
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

/** Shown once to the owner, who passes it on. */
export interface StaffCredentials {
  username: string;
  password: string;
}

/* ───────────────────────── Orders ───────────────────────── */

/**
 * What staff see. Staff work in two steps, To send → Sent (like Shopify's Unfulfilled → Fulfilled).
 * "roasting" and "packed" are older in-between steps: orders still in them count as To send.
 */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  'awaiting-payment': 'Not paid yet',
  paid: 'To send',
  roasting: 'To send',
  packed: 'To send',
  'out-for-delivery': 'Sent',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

/** What customers see. */
export const ORDER_STATUS_CUSTOMER_LABEL: Record<OrderStatus, string> = {
  'awaiting-payment': 'Waiting for payment',
  paid: 'Order received',
  roasting: 'Order received',
  packed: 'Order received',
  'out-for-delivery': 'On its way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

/** Every status an order can pass through, in order (used by the status rules). */
export const ORDER_FLOW: OrderStatus[] = ['paid', 'roasting', 'packed', 'out-for-delivery', 'delivered'];

/** The steps a customer sees: Order received → On its way → Delivered. */
export const CUSTOMER_FLOW: OrderStatus[] = ['paid', 'out-for-delivery', 'delivered'];

/** Where a status sits on the customer's three steps (roasting and packed count as received). */
export function customerStep(status: OrderStatus): number {
  if (status === 'out-for-delivery') return 1;
  if (status === 'delivered') return 2;
  return status === 'paid' || status === 'roasting' || status === 'packed' ? 0 : -1;
}

/** Statuses that still need posting. */
export const TO_SEND_STATUSES: OrderStatus[] = ['paid', 'roasting', 'packed'];

export type OrderTab = 'to-send' | 'sent' | 'all';

export const ORDER_TABS: { id: OrderTab; label: string; statuses?: OrderStatus[] }[] = [
  { id: 'to-send', label: 'To send', statuses: TO_SEND_STATUSES },
  { id: 'sent', label: 'Sent', statuses: ['out-for-delivery', 'delivered'] },
  { id: 'all', label: 'All orders' },
];

/** Old links (?tab=new, ?tab=shipped …) still land on the right tab. */
export function toOrderTab(tab: string | undefined): OrderTab {
  if (tab === 'sent' || tab === 'shipped' || tab === 'delivered') return 'sent';
  if (tab === 'all' || tab === 'cancelled' || tab === 'awaiting-payment') return 'all';
  return 'to-send';
}

export type OrderSourceId = 'CHECKOUT' | 'SUBSCRIPTION_RENEWAL' | 'ADMIN' | 'AGENT';

export interface Carrier {
  id: string;
  name: string;
  /** Tracking page, with {n} for the tracking number. */
  trackUrl?: string;
}

export const CARRIERS: Carrier[] = [
  { id: 'auspost', name: 'Australia Post', trackUrl: 'https://auspost.com.au/mypost/track/details/{n}' },
  { id: 'sendle', name: 'Sendle', trackUrl: 'https://track.sendle.com/tracking?ref={n}' },
  { id: 'startrack', name: 'StarTrack', trackUrl: 'https://startrack.com.au/track/details/{n}' },
  { id: 'other', name: 'Other' },
];

export function trackingUrl(carrierName?: string | null, trackingNumber?: string | null): string | undefined {
  if (!carrierName || !trackingNumber) return undefined;
  const carrier = CARRIERS.find((c) => c.name === carrierName);
  return carrier?.trackUrl?.replace('{n}', encodeURIComponent(trackingNumber));
}

export interface DeliveryAddress {
  line1: string;
  suburb: string;
  state: AustralianState;
  postcode: string;
  directions?: string;
}

export interface OrderLineView {
  id: string;
  sku: string;
  productName: string;
  weightGrams: number;
  grind: Grind;
  quantity: number;
  unitPrice: Money;
  lineTotal: Money;
  purchase: 'one-time' | 'subscription';
  frequency?: SubscriptionFrequency;
  traceCode?: string;
}

export interface TimelineEntry {
  at: string;
  /** "Moses (staff)", "Customer", "System", "Stripe" */
  who: string;
  /** Plain-English sentence, e.g. "Marked shipped with Australia Post 33AB…" */
  what: string;
}

export interface StaffNoteView {
  id: string;
  at: string;
  who: string;
  body: string;
}

export interface PaymentView {
  reference: string;
  provider: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
  amount: Money;
  refunded: Money;
  createdAt: string;
  confirmedAt?: string;
}

export interface AdminOrderListItem {
  number: string;
  status: OrderStatus;
  source: OrderSourceId;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  /** "2 × Legacy Coffee Estate 250 g (beans), 1 × …" */
  itemsSummary: string;
  bags: number;
  total: Money;
  refunded: Money;
  suburb?: string;
  state?: string;
  isReplacement: boolean;
  hasSubscription: boolean;
  /** Once sent. */
  shippedAt?: string;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminOrderList extends Paged<AdminOrderListItem> {
  counts: Record<OrderTab, number>;
}

export interface AdminOrder {
  id: string;
  number: string;
  status: OrderStatus;
  source: OrderSourceId;
  createdAt: string;
  paidAt?: string;
  roastedAt?: string;
  packedAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  customer: { id: string; fullName: string; email: string; phone: string; signedIn: boolean };
  address?: DeliveryAddress;
  giftMessage?: string;
  business?: { name: string; abn?: string; invoice: boolean };
  lines: OrderLineView[];
  subtotal: Money;
  discount: Money;
  deliveryFee: Money;
  total: Money;
  payments: PaymentView[];
  /** Paid minus refunded: the most that can still be refunded. */
  refundable: Money;
  replacementFor?: string;
  replacements: string[];
  subscriptionId?: string;
  timeline: TimelineEntry[];
  notes: StaffNoteView[];
}

/** Bags ordered but not sent yet, per coffee, size and grind (the roasting list). */
export interface ToRoastRow {
  productId: string;
  productName: string;
  weightGrams: number;
  grind: Grind;
  bags: number;
  orders: number;
}

export interface PackResult {
  packed: string[];
  /** Lines packed without a trace code because no roast was recorded for that coffee and size. */
  missingTrace: { orderNumber: string; productName: string; weightGrams: number }[];
}

/* ───────────────────────── Roasts and trace codes ───────────────────────── */

export interface RoastView {
  code: string;
  roastedOn: string;
  productId: string;
  productName: string;
  lotCode?: string;
  roastLevel: RoastLevel;
  greenKg: number;
  roastedKg?: number;
  notes?: string;
  /** One trace code per bag size, printed on the bag labels. */
  traceCodes: { code: string; weightGrams: number; bestBefore: string }[];
  createdAt: string;
}

/* ───────────────────────── Subscriptions ───────────────────────── */

export type SubscriptionStatusId = 'ACTIVE' | 'PAUSED' | 'CANCELLED';
export type SubscriptionTab = 'active' | 'attention' | 'paused' | 'cancelled';

export interface SubscriptionView {
  id: string;
  status: SubscriptionStatusId;
  /** The last renewal failed and nobody has fixed it yet. */
  needsAttention: boolean;
  attentionReason?: string;
  productName: string;
  productSlug: string;
  sku: string;
  weightGrams: number;
  grind: Grind;
  quantity: number;
  frequency: SubscriptionFrequency;
  nextChargeOn: string;
  price: Money;
  discountPct: number;
  hasSavedCard: boolean;
  address?: DeliveryAddress;
  customer: { id: string; fullName: string; email: string };
  createdAt: string;
  history: { chargeOn: string; status: string; orderNumber?: string; note?: string }[];
}

export type SubscriptionAction =
  | { action: 'pause' }
  | { action: 'resume'; nextChargeOn?: string }
  | { action: 'cancel' }
  | { action: 'skip' }
  | { action: 'change-date'; nextChargeOn: string }
  | { action: 'change-item'; sku?: string; grind?: Grind; quantity?: number; frequency?: SubscriptionFrequency }
  | { action: 'change-address'; address: DeliveryAddress };

/* ───────────────────────── Customers ───────────────────────── */

export interface AdminCustomerListItem {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  orders: number;
  spent: Money;
  activeSubscriptions: number;
  signedIn: boolean;
  lastOrderAt?: string;
  createdAt: string;
}

export interface AdminCustomer extends AdminCustomerListItem {
  address?: DeliveryAddress;
  recentOrders: AdminOrderListItem[];
  subscriptions: SubscriptionView[];
  notes: StaffNoteView[];
}

/* ───────────────────────── Enquiries and green lots ───────────────────────── */

export type InquiryStageId = 'NEW' | 'SAMPLE_SENT' | 'NEGOTIATING' | 'CONTRACTED' | 'LOST';

export const INQUIRY_STAGE_LABEL: Record<InquiryStageId, string> = {
  NEW: 'New',
  SAMPLE_SENT: 'Sample sent',
  NEGOTIATING: 'In talks',
  CONTRACTED: 'Won',
  LOST: 'Lost',
};

export const INQUIRY_STAGES: InquiryStageId[] = ['NEW', 'SAMPLE_SENT', 'NEGOTIATING', 'CONTRACTED', 'LOST'];

export const INQUIRY_TYPE_LABEL: Record<InquiryType, string> = {
  sample: 'Sample request',
  quote: 'Quote request',
  general: 'Message',
  wholesale: 'Wholesale application',
};

export interface AdminInquiryListItem {
  id: string;
  reference: string;
  type: InquiryType;
  stage: InquiryStageId;
  company: string;
  contactName: string;
  email: string;
  country: string;
  lotCodes: string[];
  createdAt: string;
}

export interface AllocationView {
  id: string;
  lotCode: string;
  lotName: string;
  buyerName: string;
  bags: number;
  status: 'ACTIVE' | 'CANCELLED';
  note?: string;
  inquiryReference?: string;
  inquiryId?: string;
  createdAt: string;
  cancelledAt?: string;
}

export interface AdminInquiry extends AdminInquiryListItem {
  phone?: string;
  roasterType?: string;
  volumeBags?: number;
  businessType?: string;
  monthlyKg?: number;
  location?: string;
  message?: string;
  allocations: AllocationView[];
  notes: StaffNoteView[];
  timeline: TimelineEntry[];
}

export interface AdminLotListItem {
  code: string;
  name: string;
  species: Species;
  process: Process;
  regionName: string;
  status: LotStatus;
  bagKg: number;
  bagsTotal: number;
  bagsAllocated: number;
  bagsAvailable: number;
  isSample: boolean;
}

export interface AdminLot extends AdminLotListItem {
  input: LotInput;
  allocations: AllocationView[];
}

/** Add-lot / edit-lot form. Only code, origin and bag fields are required; quality can follow. */
export interface LotInput {
  code: string;
  name: string;
  species: Species;
  process: Process;
  producerType: FarmType;
  varieties: string[];
  grade: string;
  regionId: string;
  farmId?: string;
  harvestSeason: string;
  /** e.g. "Oct–Jan" */
  harvestMonths: string;
  bagKg: number;
  /** e.g. "GrainPro-lined jute" */
  bagType: string;
  bagsTotal: number;
  minBags: number;
  warehouse: string;
  incoterms: string[];
  shipmentWindow: string;
  priceType: 'on-request' | 'indicative';
  /** US cents per kg when indicative. */
  pricePerKg?: number;
  priceBasis?: string;
  cupScore?: number;
  cupNotes: string[];
  moisturePct?: number;
  screen?: string;
  altitudeMin?: number;
  altitudeMax?: number;
  summary: string;
  status: Exclude<LotStatus, 'sold-out'>;
}

/* ───────────────────────── Coffees and stock ───────────────────────── */

export interface StockCounts {
  /** Everything ever added (stock in and positive adjustments). */
  received: number;
  sold: number;
  /** Held by checkouts that aren't paid yet. */
  held: number;
  /** Damaged, recounts, returns (negative or positive). */
  adjusted: number;
  /** What can still be sold. */
  left: number;
}

export interface AdminVariant {
  id: string;
  sku: string;
  weightGrams: number;
  price: Money;
  isActive: boolean;
  lowStockAt: number;
  stock: StockCounts;
  isLow: boolean;
}

export interface AdminProductListItem {
  id: string;
  slug: string;
  name: string;
  isActive: boolean;
  isSample: boolean;
  label: BagLabel;
  variants: AdminVariant[];
}

export interface AdminProduct extends AdminProductListItem {
  input: ProductInput;
  movements: { at: string; sku: string; delta: number; reason: string; note?: string; who: string; orderNumber?: string }[];
}

export interface VariantInput {
  /** Set when editing an existing size. */
  id?: string;
  weightGrams: 250 | 500 | 1000;
  /** Price in cents (AUD). */
  price: number;
  isActive: boolean;
  /** Only used when adding a size: bags to start with. */
  initialStock?: number;
  lowStockAt?: number;
}

/** Add-coffee / edit-coffee form. */
export interface ProductInput {
  name: string;
  tagline: string;
  description: string;
  species: Species[];
  process: Process;
  roastLevel: RoastLevel;
  regionId: string;
  farmId?: string;
  lotCode?: string;
  varieties: string[];
  tastingNotes: string[];
  profile: TasteProfile;
  bestFor: BrewMethod[];
  label: BagLabel;
  isActive: boolean;
  variants: VariantInput[];
}

/** Bag colour pairs PM can pick from. */
export const BAG_LABEL_PRESETS: { name: string; label: BagLabel }[] = [
  { name: 'Forest', label: { base: '#0f2620', ink: '#f4efe6', accent: '#e0a43a' } },
  { name: 'Leaf', label: { base: '#0f6e5a', ink: '#f4efe6', accent: '#e0a43a' } },
  { name: 'Cherry', label: { base: '#b23a2b', ink: '#f4efe6', accent: '#141a17' } },
  { name: 'Sun', label: { base: '#e0a43a', ink: '#141a17', accent: '#b23a2b' } },
  { name: 'Kraft', label: { base: '#c8a97e', ink: '#141a17', accent: '#0f6e5a' } },
  { name: 'Ink', label: { base: '#141a17', ink: '#f4efe6', accent: '#e0a43a' } },
];

/* ───────────────────────── Today, newsletter, notes ───────────────────────── */

export interface AdminToday {
  /** Paid, not sent yet (includes the older roasting/packed steps). */
  toSend: number;
  awaitingPayment: number;
  needsAttention: number;
  newEnquiries: number;
  lowStock: { productName: string; weightGrams: number; left: number }[];
  salesThisWeek: Money;
  ordersThisWeek: number;
}

export interface NewsletterRow {
  email: string;
  source?: string;
  createdAt: string;
  unsubscribed: boolean;
}

export type NoteEntity = 'Order' | 'Customer' | 'Subscription' | 'Inquiry';

/* ───────────────────────── Customer accounts ───────────────────────── */

export interface CustomerMe {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  address?: DeliveryAddress;
}

export interface AccountOrderSummary {
  number: string;
  status: OrderStatus;
  createdAt: string;
  total: Money;
  itemsSummary: string;
  refunded: Money;
}

export interface AccountOrder extends AccountOrderSummary {
  lines: OrderLineView[];
  subtotal: Money;
  discount: Money;
  deliveryFee: Money;
  address?: DeliveryAddress;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  steps: { status: OrderStatus; label: string; at?: string; done: boolean }[];
  canCancel: boolean;
  canEditAddress: boolean;
  cancelReason?: string;
}

export interface SessionResult {
  token: string;
  expiresAt: string;
}
