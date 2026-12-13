import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type AdminOrder,
  type AdminOrderList,
  type Grind,
  ORDER_TABS,
  type OrderTab,
  TO_SEND_STATUSES,
  type StaffNoteView,
  type ToRoastRow,
  money,
  trackingUrl,
} from '@boldstone/shared';
import type { Prisma } from '../generated/prisma/client.js';
import type { OrderStatus as DbOrderStatus } from '../generated/prisma/enums.js';
import { describeActor } from '../common/actor.js';
import { fromDb, toDb } from '../common/enum-map.js';
import { toTimeline } from '../common/timeline.js';
import { refundable } from '../orders/order-rules.js';
import {
  ORDER_LIST_INCLUDE,
  addressOf,
  iso,
  lineViews,
  orderStatus,
  paymentViews,
  toListItem,
} from '../orders/order-views.js';
import { PrismaService } from '../prisma/prisma.service.js';

export const PAGE_SIZE = 25;

export function tabWhere(tab: OrderTab): Prisma.OrderWhereInput {
  const statuses = ORDER_TABS.find((t) => t.id === tab)?.statuses;
  return statuses ? { status: { in: statuses.map((s) => toDb<DbOrderStatus>(s)) } } : {};
}

export function searchWhere(q?: string): Prisma.OrderWhereInput {
  const term = q?.trim();
  if (!term) return {};
  return {
    OR: [
      { number: { contains: term, mode: 'insensitive' } },
      { customer: { email: { contains: term, mode: 'insensitive' } } },
      { customer: { fullName: { contains: term, mode: 'insensitive' } } },
      { trackingNumber: { contains: term, mode: 'insensitive' } },
    ],
  };
}

@Injectable()
export class AdminOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tab: OrderTab = 'to-send', q?: string, page = 1): Promise<AdminOrderList> {
    const where: Prisma.OrderWhereInput = { AND: [tabWhere(tab), searchWhere(q)] };
    const [rows, total, grouped, all] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: ORDER_LIST_INCLUDE,
        // To send: oldest first, so the longest-waiting goes out first. Everything else: newest first.
        orderBy: { createdAt: tab === 'to-send' ? 'asc' : 'desc' },
        skip: (Math.max(1, page) - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      this.prisma.order.count({ where }),
      this.prisma.order.groupBy({ by: ['status'], where: searchWhere(q), _count: { _all: true } }),
      this.prisma.order.count({ where: searchWhere(q) }),
    ]);
    const counts = Object.fromEntries(ORDER_TABS.map((t) => [t.id, 0])) as Record<OrderTab, number>;
    for (const g of grouped) {
      const tabId = ORDER_TABS.find((t) => t.statuses?.includes(fromDb(g.status)))?.id;
      if (tabId) counts[tabId] += g._count._all;
    }
    counts.all = all;
    return { items: rows.map(toListItem), total, page, pageSize: PAGE_SIZE, counts };
  }

  async get(number: string): Promise<AdminOrder> {
    const row = await this.prisma.order.findUnique({
      where: { number: number.trim().toUpperCase() },
      include: {
        ...ORDER_LIST_INCLUDE,
        replacementFor: { select: { number: true } },
        replacements: { select: { number: true } },
      },
    });
    if (!row) throw new NotFoundException(`No order ${number}`);
    const [audit, notes] = await Promise.all([
      this.prisma.auditLog.findMany({ where: { entity: 'Order', entityId: row.id }, orderBy: { createdAt: 'asc' } }),
      this.notes('Order', row.id),
    ]);
    const address = addressOf(row);
    const url = trackingUrl(row.carrier, row.trackingNumber);
    return {
      id: row.id,
      number: row.number,
      status: orderStatus(row),
      source: row.source,
      createdAt: row.createdAt.toISOString(),
      ...opt('paidAt', iso(row.paidAt)),
      ...opt('roastedAt', iso(row.roastedAt)),
      ...opt('packedAt', iso(row.packedAt)),
      ...opt('shippedAt', iso(row.shippedAt)),
      ...opt('deliveredAt', iso(row.deliveredAt)),
      ...opt('cancelledAt', iso(row.cancelledAt)),
      ...opt('cancelReason', row.cancelReason ?? undefined),
      ...opt('carrier', row.carrier ?? undefined),
      ...opt('trackingNumber', row.trackingNumber ?? undefined),
      ...opt('trackingUrl', url),
      customer: {
        id: row.customer.id,
        fullName: row.customer.fullName,
        email: row.customer.email,
        phone: row.customer.phone,
        signedIn: Boolean(row.customer.googleSub),
      },
      ...opt('address', address),
      ...opt('giftMessage', row.giftMessage ?? undefined),
      ...(row.businessName
        ? { business: { name: row.businessName, ...(row.businessTin ? { abn: row.businessTin } : {}), invoice: row.invoiceRequested } }
        : {}),
      lines: lineViews(row),
      subtotal: money(row.subtotalAmount, row.currency),
      discount: money(row.discountAmount, row.currency),
      deliveryFee: money(row.deliveryFeeAmount, row.currency),
      total: money(row.totalAmount, row.currency),
      payments: paymentViews(row),
      refundable: money(refundable(row.payments), row.currency),
      ...opt('replacementFor', row.replacementFor?.number),
      replacements: row.replacements.map((r) => r.number),
      ...opt('subscriptionId', row.subscriptionId ?? undefined),
      timeline: toTimeline(audit, row.currency),
      notes,
    };
  }

  /** Bags ordered but not sent yet, per coffee, size and grind (the roasting list). */
  async toRoast(): Promise<ToRoastRow[]> {
    const lines = await this.prisma.orderLine.findMany({
      where: { order: { status: { in: TO_SEND_STATUSES.map((s) => toDb<DbOrderStatus>(s)) } } },
      include: { variant: { include: { product: true } } },
    });
    const rows = new Map<string, ToRoastRow & { orderIds: Set<string> }>();
    for (const l of lines) {
      const key = `${l.variant.productId}|${l.weightGrams}|${l.grind}`;
      const row =
        rows.get(key) ??
        {
          productId: l.variant.productId,
          productName: l.variant.product.name,
          weightGrams: l.weightGrams,
          grind: fromDb<Grind>(l.grind),
          bags: 0,
          orders: 0,
          orderIds: new Set<string>(),
        };
      row.bags += l.quantity;
      row.orderIds.add(l.orderId);
      row.orders = row.orderIds.size;
      rows.set(key, row);
    }
    return [...rows.values()]
      .map(({ orderIds: _ids, ...r }) => r)
      .sort((a, b) => a.productName.localeCompare(b.productName) || a.weightGrams - b.weightGrams || a.grind.localeCompare(b.grind));
  }

  async notes(entity: string, entityId: string): Promise<StaffNoteView[]> {
    const rows = await this.prisma.staffNote.findMany({
      where: { entity, entityId },
      include: { staff: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((n) => ({ id: n.id, at: n.createdAt.toISOString(), who: n.staff.name, body: n.body }));
  }
}

function opt<K extends string, V>(key: K, value: V | undefined): Partial<Record<K, V>> {
  return value === undefined ? {} : ({ [key]: value } as Record<K, V>);
}

export { describeActor };
