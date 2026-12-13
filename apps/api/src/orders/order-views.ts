import {
  type AccountOrder,
  type AccountOrderSummary,
  type AdminOrderListItem,
  type AustralianState,
  type DeliveryAddress,
  type Grind,
  type Money,
  CUSTOMER_FLOW,
  customerStep,
  ORDER_STATUS_CUSTOMER_LABEL,
  type OrderLineView,
  type OrderSourceId,
  type OrderStatus,
  type PaymentView,
  type SubscriptionFrequency,
  money,
  trackingUrl,
} from '@boldstone/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { fromDb } from '../common/enum-map.js';
import { customerCanCancel, customerCanEditAddress, itemsSummary } from './order-rules.js';

export const ORDER_LIST_INCLUDE = {
  customer: true,
  lines: true,
  payments: true,
  subscription: false,
} satisfies Prisma.OrderInclude;

export type OrderRow = Prisma.OrderGetPayload<{ include: { customer: true; lines: true; payments: true } }>;

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : undefined);

export function orderStatus(row: { status: string }): OrderStatus {
  return fromDb<OrderStatus>(row.status);
}

export function addressOf(row: {
  deliveryLine1: string | null;
  deliverySuburb: string | null;
  deliveryState: string | null;
  deliveryPostcode: string | null;
  deliveryDirections: string | null;
}): DeliveryAddress | undefined {
  if (!row.deliveryLine1 || !row.deliverySuburb || !row.deliveryState || !row.deliveryPostcode) return undefined;
  return {
    line1: row.deliveryLine1,
    suburb: row.deliverySuburb,
    state: row.deliveryState as AustralianState,
    postcode: row.deliveryPostcode,
    ...(row.deliveryDirections ? { directions: row.deliveryDirections } : {}),
  };
}

export function lineViews(row: OrderRow): OrderLineView[] {
  return row.lines.map((l) => ({
    id: l.id,
    sku: l.sku,
    productName: l.productName,
    weightGrams: l.weightGrams,
    grind: fromDb<Grind>(l.grind),
    quantity: l.quantity,
    unitPrice: money(l.unitPriceAmount, row.currency),
    lineTotal: money(l.lineTotalAmount, row.currency),
    purchase: fromDb<'one-time' | 'subscription'>(l.purchase),
    ...(l.frequency ? { frequency: fromDb<SubscriptionFrequency>(l.frequency) } : {}),
    ...(l.traceCode ? { traceCode: l.traceCode } : {}),
  }));
}

export function paymentViews(row: OrderRow): PaymentView[] {
  return row.payments.map((p) => ({
    reference: p.reference,
    provider: p.provider,
    status: p.status,
    amount: money(p.amount, p.currency),
    refunded: money(p.refundedAmount, p.currency),
    createdAt: p.createdAt.toISOString(),
    ...(p.confirmedAt ? { confirmedAt: p.confirmedAt.toISOString() } : {}),
  }));
}

export function refundedTotal(row: OrderRow): Money {
  return money(
    row.payments.reduce((n, p) => n + p.refundedAmount, 0),
    row.currency,
  );
}

export function summaryOf(row: OrderRow): string {
  return itemsSummary(row.lines.map((l) => ({ ...l, grind: l.grind })));
}

export function toListItem(row: OrderRow): AdminOrderListItem {
  return {
    number: row.number,
    status: orderStatus(row),
    source: row.source as OrderSourceId,
    createdAt: row.createdAt.toISOString(),
    customerName: row.customer.fullName || row.customer.email,
    customerEmail: row.customer.email,
    itemsSummary: summaryOf(row),
    bags: row.lines.reduce((n, l) => n + l.quantity, 0),
    total: money(row.totalAmount, row.currency),
    refunded: refundedTotal(row),
    ...(row.deliverySuburb ? { suburb: row.deliverySuburb } : {}),
    ...(row.deliveryState ? { state: row.deliveryState } : {}),
    isReplacement: Boolean(row.replacementForId),
    hasSubscription: row.lines.some((l) => l.purchase === 'subscription'),
    ...(row.shippedAt ? { shippedAt: row.shippedAt.toISOString() } : {}),
    ...(row.carrier ? { carrier: row.carrier } : {}),
    ...(row.trackingNumber ? { trackingNumber: row.trackingNumber } : {}),
    ...(trackingUrl(row.carrier, row.trackingNumber) ? { trackingUrl: trackingUrl(row.carrier, row.trackingNumber)! } : {}),
  };
}

export function toAccountSummary(row: OrderRow): AccountOrderSummary {
  return {
    number: row.number,
    status: orderStatus(row),
    createdAt: row.createdAt.toISOString(),
    total: money(row.totalAmount, row.currency),
    itemsSummary: summaryOf(row),
    refunded: refundedTotal(row),
  };
}

export function toAccountOrder(row: OrderRow): AccountOrder {
  const status = orderStatus(row);
  // Customers see three steps: Order received → On its way → Delivered.
  const at: Partial<Record<OrderStatus, Date | null>> = {
    paid: row.paidAt,
    'out-for-delivery': row.shippedAt,
    delivered: row.deliveredAt,
  };
  const reached = customerStep(status);
  const address = addressOf(row);
  const url = trackingUrl(row.carrier, row.trackingNumber);
  return {
    ...toAccountSummary(row),
    lines: lineViews(row),
    subtotal: money(row.subtotalAmount, row.currency),
    discount: money(row.discountAmount, row.currency),
    deliveryFee: money(row.deliveryFeeAmount, row.currency),
    ...(address ? { address } : {}),
    ...(row.carrier ? { carrier: row.carrier } : {}),
    ...(row.trackingNumber ? { trackingNumber: row.trackingNumber } : {}),
    ...(url ? { trackingUrl: url } : {}),
    steps: CUSTOMER_FLOW.map((s, i) => ({
      status: s,
      label: ORDER_STATUS_CUSTOMER_LABEL[s],
      ...(iso(at[s]) ? { at: iso(at[s]) } : {}),
      done: reached >= i,
    })),
    // Free replacements are sorted out with staff, not cancelled online.
    canCancel: customerCanCancel(status) && row.source !== 'ADMIN',
    canEditAddress: customerCanEditAddress(status),
    ...(row.cancelReason ? { cancelReason: row.cancelReason } : {}),
  };
}

export { iso };
