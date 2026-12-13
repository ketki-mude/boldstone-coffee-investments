import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  type AdminCustomer,
  type AdminCustomerListItem,
  type AdminInquiry,
  type AdminInquiryListItem,
  type AdminToday,
  INQUIRY_STAGE_LABEL,
  type InquiryStageId,
  type InquiryType,
  type NewsletterRow,
  type Paged,
  type SubscriptionTab,
  type SubscriptionView,
  money,
} from '@boldstone/shared';
import type { Prisma } from '../generated/prisma/client.js';
import type { InquiryStage } from '../generated/prisma/enums.js';
import type { Actor } from '../common/actor.js';
import { addDaysIso, isoToDbDate, todayLocal } from '../common/dates.js';
import { fromDb } from '../common/enum-map.js';
import { toTimeline } from '../common/timeline.js';
import { AuditService } from '../audit/audit.service.js';
import { savedAddress } from '../auth/customer-me.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { ORDER_LIST_INCLUDE, toListItem } from '../orders/order-views.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SUBSCRIPTION_INCLUDE, attentionOf, toSubscriptionView } from '../subscriptions/subscription-changes.service.js';
import { allocationView } from './admin-catalog.service.js';
import { AdminOrdersService, PAGE_SIZE } from './admin-orders.service.js';

/** Orders that count as sales (paid, whatever happened next). */
const SOLD: Prisma.OrderWhereInput = { status: { notIn: ['awaiting_payment', 'cancelled'] } };

@Injectable()
export class AdminPeopleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
    private readonly audit: AuditService,
    private readonly orders: AdminOrdersService,
  ) {}

  /* ───────────── Today ───────────── */

  async today(now = new Date()): Promise<AdminToday> {
    const weekAgo = isoToDbDate(addDaysIso(todayLocal(now), -6));
    const [byStatus, enquiries, subs, variants, week] = await Promise.all([
      this.prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.inquiry.count({ where: { stage: 'NEW' } }),
      this.prisma.subscription.findMany({ where: { status: 'ACTIVE' }, include: SUBSCRIPTION_INCLUDE }),
      this.prisma.productVariant.findMany({ where: { isActive: true, product: { isActive: true } }, include: { product: true } }),
      this.prisma.order.aggregate({ where: { ...SOLD, paidAt: { gte: weekAgo } }, _sum: { totalAmount: true }, _count: { _all: true } }),
    ]);
    const count = (s: string) => byStatus.find((g) => g.status === s)?._count._all ?? 0;
    const counts = await this.inventory.countsByVariant(variants.map((v) => v.id));
    return {
      newOrders: count('paid'),
      roasting: count('roasting'),
      packed: count('packed'),
      awaitingPayment: count('awaiting_payment'),
      needsAttention: subs.filter((s) => attentionOf(s).needsAttention).length,
      newEnquiries: enquiries,
      lowStock: variants
        .filter((v) => (counts.get(v.id)?.left ?? 0) <= v.lowStockAt)
        .map((v) => ({ productName: v.product.name, weightGrams: v.weightGrams, left: Math.max(0, counts.get(v.id)?.left ?? 0) }))
        .sort((a, b) => a.left - b.left),
      salesThisWeek: money(week._sum.totalAmount ?? 0, 'AUD'),
      ordersThisWeek: week._count._all,
    };
  }

  /* ───────────── Customers ───────────── */

  async customers(q?: string, page = 1): Promise<Paged<AdminCustomerListItem>> {
    const term = q?.trim();
    const where: Prisma.CustomerWhereInput = term
      ? {
          OR: [
            { email: { contains: term, mode: 'insensitive' } },
            { fullName: { contains: term, mode: 'insensitive' } },
            { phone: { contains: term } },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        include: {
          orders: { where: SOLD, select: { totalAmount: true, createdAt: true } },
          subscriptions: { where: { status: 'ACTIVE' }, select: { id: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (Math.max(1, page) - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      this.prisma.customer.count({ where }),
    ]);
    return { items: rows.map((c) => this.customerItem(c)), total, page, pageSize: PAGE_SIZE };
  }

  async customer(id: string): Promise<AdminCustomer> {
    const c = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        orders: { where: SOLD, select: { totalAmount: true, createdAt: true } },
        subscriptions: { where: { status: 'ACTIVE' }, select: { id: true } },
      },
    });
    if (!c) throw new NotFoundException('No such customer.');
    const [recent, subs, notes] = await Promise.all([
      this.prisma.order.findMany({ where: { customerId: id }, include: ORDER_LIST_INCLUDE, orderBy: { createdAt: 'desc' }, take: 20 }),
      this.prisma.subscription.findMany({ where: { customerId: id }, include: SUBSCRIPTION_INCLUDE, orderBy: { createdAt: 'desc' } }),
      this.orders.notes('Customer', id),
    ]);
    const address = savedAddress(c);
    return {
      ...this.customerItem(c),
      ...(address ? { address } : {}),
      recentOrders: recent.map(toListItem),
      subscriptions: subs.map(toSubscriptionView),
      notes,
    };
  }

  private customerItem(c: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    googleSub: string | null;
    createdAt: Date;
    orders: { totalAmount: number; createdAt: Date }[];
    subscriptions: { id: string }[];
  }): AdminCustomerListItem {
    const last = c.orders.reduce<Date | null>((d, o) => (!d || o.createdAt > d ? o.createdAt : d), null);
    return {
      id: c.id,
      fullName: c.fullName,
      email: c.email,
      phone: c.phone,
      orders: c.orders.length,
      spent: money(c.orders.reduce((n, o) => n + o.totalAmount, 0), 'AUD'),
      activeSubscriptions: c.subscriptions.length,
      signedIn: Boolean(c.googleSub),
      ...(last ? { lastOrderAt: last.toISOString() } : {}),
      createdAt: c.createdAt.toISOString(),
    };
  }

  /* ───────────── Subscriptions ───────────── */

  async subscriptions(tab: SubscriptionTab = 'active', q?: string): Promise<{ items: SubscriptionView[]; counts: Record<SubscriptionTab, number> }> {
    const term = q?.trim();
    const rows = await this.prisma.subscription.findMany({
      where: term
        ? { customer: { OR: [{ email: { contains: term, mode: 'insensitive' } }, { fullName: { contains: term, mode: 'insensitive' } }] } }
        : {},
      include: SUBSCRIPTION_INCLUDE,
      orderBy: { nextChargeOn: 'asc' },
    });
    const views = rows.map(toSubscriptionView);
    const inTab = (v: SubscriptionView, t: SubscriptionTab) =>
      t === 'attention'
        ? v.needsAttention
        : t === 'active'
          ? v.status === 'ACTIVE' && !v.needsAttention
          : t === 'paused'
            ? v.status === 'PAUSED'
            : v.status === 'CANCELLED';
    const tabs: SubscriptionTab[] = ['active', 'attention', 'paused', 'cancelled'];
    return {
      items: views.filter((v) => inTab(v, tab)),
      counts: Object.fromEntries(tabs.map((t) => [t, views.filter((v) => inTab(v, t)).length])) as Record<SubscriptionTab, number>,
    };
  }

  /* ───────────── Enquiries ───────────── */

  async inquiries(stage?: InquiryStageId, type?: InquiryType, q?: string): Promise<{ items: AdminInquiryListItem[]; counts: Record<InquiryStageId, number> }> {
    const term = q?.trim();
    const search: Prisma.InquiryWhereInput = term
      ? {
          OR: [
            { reference: { contains: term, mode: 'insensitive' } },
            { company: { contains: term, mode: 'insensitive' } },
            { contactName: { contains: term, mode: 'insensitive' } },
            { email: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {};
    const [rows, grouped] = await Promise.all([
      this.prisma.inquiry.findMany({
        where: { ...search, ...(stage ? { stage: stage as InquiryStage } : {}), ...(type ? { type } : {}) },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      this.prisma.inquiry.groupBy({ by: ['stage'], where: { ...search, ...(type ? { type } : {}) }, _count: { _all: true } }),
    ]);
    const counts = { NEW: 0, SAMPLE_SENT: 0, NEGOTIATING: 0, CONTRACTED: 0, LOST: 0 } as Record<InquiryStageId, number>;
    for (const g of grouped) counts[g.stage as InquiryStageId] = g._count._all;
    return { items: rows.map((r) => this.inquiryItem(r)), counts };
  }

  async inquiry(id: string): Promise<AdminInquiry> {
    const r = await this.prisma.inquiry.findUnique({
      where: { id },
      include: { allocations: { include: { lot: true }, orderBy: { createdAt: 'desc' } } },
    });
    if (!r) throw new NotFoundException('No such enquiry.');
    const [audit, notes] = await Promise.all([
      this.prisma.auditLog.findMany({ where: { entity: 'Inquiry', entityId: id }, orderBy: { createdAt: 'asc' } }),
      this.orders.notes('Inquiry', id),
    ]);
    return {
      ...this.inquiryItem(r),
      ...(r.phone ? { phone: r.phone } : {}),
      ...(r.roasterType ? { roasterType: fromDb(r.roasterType) } : {}),
      ...(r.volumeBags != null ? { volumeBags: r.volumeBags } : {}),
      ...(r.businessType ? { businessType: fromDb(r.businessType) } : {}),
      ...(r.monthlyKg != null ? { monthlyKg: r.monthlyKg } : {}),
      ...(r.location ? { location: r.location } : {}),
      ...(r.message ? { message: r.message } : {}),
      allocations: r.allocations.map((a) => allocationView({ ...a, inquiry: { reference: r.reference } }, a.lot.name)),
      notes,
      timeline: toTimeline(audit),
    };
  }

  async setStage(id: string, stage: InquiryStageId, actor: Actor): Promise<void> {
    if (!(stage in INQUIRY_STAGE_LABEL)) throw new BadRequestException('Unknown stage.');
    const r = await this.prisma.inquiry.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('No such enquiry.');
    if (r.stage === stage) return;
    await this.prisma.inquiry.update({ where: { id }, data: { stage: stage as InquiryStage } });
    await this.audit.record({
      actor,
      action: 'inquiry.stage_changed',
      entity: 'Inquiry',
      entityId: id,
      data: { from: r.stage, to: stage, label: INQUIRY_STAGE_LABEL[stage] },
    });
  }

  private inquiryItem(r: {
    id: string;
    reference: string;
    type: string;
    stage: string;
    company: string;
    contactName: string;
    email: string;
    country: string;
    lotCodes: string[];
    createdAt: Date;
  }): AdminInquiryListItem {
    return {
      id: r.id,
      reference: r.reference,
      type: r.type as InquiryType,
      stage: r.stage as InquiryStageId,
      company: r.company,
      contactName: r.contactName,
      email: r.email,
      country: r.country,
      lotCodes: r.lotCodes,
      createdAt: r.createdAt.toISOString(),
    };
  }

  /* ───────────── Newsletter ───────────── */

  async newsletter(): Promise<NewsletterRow[]> {
    const rows = await this.prisma.newsletterSignup.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map((r) => ({
      email: r.email,
      ...(r.source ? { source: r.source } : {}),
      createdAt: r.createdAt.toISOString(),
      unsubscribed: Boolean(r.unsubscribedAt),
    }));
  }
}
