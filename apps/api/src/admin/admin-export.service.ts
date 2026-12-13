import { BadRequestException, Injectable } from '@nestjs/common';
import { INQUIRY_STAGE_LABEL, INQUIRY_TYPE_LABEL, ORDER_STATUS_LABEL, type InquiryStageId, type InquiryType } from '@boldstone/shared';
import { fromDb } from '../common/enum-map.js';
import { itemsSummary } from '../orders/order-rules.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toCsv } from './csv.js';

export type ExportKind = 'orders' | 'customers' | 'enquiries' | 'newsletter';
export const EXPORT_KINDS: ExportKind[] = ['orders', 'customers', 'enquiries', 'newsletter'];

const dollars = (cents: number) => (cents / 100).toFixed(2);
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : '');

/** CSV downloads for the books, Mailchimp and anything else PM wants to do in a spreadsheet. */
@Injectable()
export class AdminExportService {
  constructor(private readonly prisma: PrismaService) {}

  async build(kind: ExportKind, opts: { from?: string; to?: string } = {}): Promise<{ filename: string; csv: string }> {
    const range = this.range(opts);
    const stamp = new Date().toISOString().slice(0, 10);
    switch (kind) {
      case 'orders':
        return { filename: `boldstone-orders-${stamp}.csv`, csv: await this.orders(range) };
      case 'customers':
        return { filename: `boldstone-customers-${stamp}.csv`, csv: await this.customers() };
      case 'enquiries':
        return { filename: `boldstone-enquiries-${stamp}.csv`, csv: await this.enquiries(range) };
      case 'newsletter':
        return { filename: `boldstone-newsletter-${stamp}.csv`, csv: await this.newsletter() };
      default:
        throw new BadRequestException('Unknown export.');
    }
  }

  private range(opts: { from?: string; to?: string }) {
    const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
    const from = valid(opts.from);
    const to = valid(opts.to);
    return {
      ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
      ...(to ? { lt: new Date(new Date(`${to}T00:00:00.000Z`).getTime() + 86_400_000) } : {}),
    };
  }

  private async orders(createdAt: { gte?: Date; lt?: Date }): Promise<string> {
    const rows = await this.prisma.order.findMany({
      where: Object.keys(createdAt).length ? { createdAt } : {},
      include: { customer: true, lines: true, payments: true, replacementFor: { select: { number: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return toCsv(
      [
        'Order', 'Date', 'Status', 'Type', 'Customer', 'Email', 'Phone', 'Items', 'Bags',
        'Subtotal', 'Discount', 'Delivery', 'Total', 'Refunded', 'Currency', 'Payment reference',
        'Street', 'Suburb', 'State', 'Postcode', 'Business', 'ABN', 'Tax invoice', 'Carrier', 'Tracking',
        'Paid', 'Shipped', 'Delivered', 'Cancelled', 'Cancel reason', 'Replacement for',
      ],
      rows.map((o) => [
        o.number,
        day(o.createdAt),
        ORDER_STATUS_LABEL[fromDb<keyof typeof ORDER_STATUS_LABEL>(o.status)],
        o.source === 'SUBSCRIPTION_RENEWAL' ? 'Subscription renewal' : o.source === 'ADMIN' ? 'Replacement' : 'Shop',
        o.customer.fullName,
        o.customer.email,
        o.customer.phone,
        itemsSummary(o.lines),
        o.lines.reduce((n, l) => n + l.quantity, 0),
        dollars(o.subtotalAmount),
        dollars(o.discountAmount),
        dollars(o.deliveryFeeAmount),
        dollars(o.totalAmount),
        dollars(o.payments.reduce((n, p) => n + p.refundedAmount, 0)),
        o.currency,
        o.payments.find((p) => p.status === 'SUCCEEDED' || p.status === 'REFUNDED')?.reference ?? '',
        o.deliveryLine1 ?? '',
        o.deliverySuburb ?? '',
        o.deliveryState ?? '',
        o.deliveryPostcode ?? '',
        o.businessName ?? '',
        o.businessTin ?? '',
        o.invoiceRequested ? 'Yes' : '',
        o.carrier ?? '',
        o.trackingNumber ?? '',
        day(o.paidAt),
        day(o.shippedAt),
        day(o.deliveredAt),
        day(o.cancelledAt),
        o.cancelReason ?? '',
        o.replacementFor?.number ?? '',
      ]),
    );
  }

  private async customers(): Promise<string> {
    const rows = await this.prisma.customer.findMany({
      include: {
        orders: { where: { status: { notIn: ['awaiting_payment', 'cancelled'] } }, select: { totalAmount: true } },
        subscriptions: { where: { status: 'ACTIVE' }, select: { id: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return toCsv(
      ['Name', 'Email', 'Phone', 'Signed in with Google', 'Orders', 'Spent (AUD)', 'Active subscriptions', 'Suburb', 'State', 'Postcode', 'First seen'],
      rows
        .filter((c) => !c.accountDeletedAt)
        .map((c) => [
          c.fullName,
          c.email,
          c.phone,
          c.googleSub ? 'Yes' : '',
          c.orders.length,
          dollars(c.orders.reduce((n, o) => n + o.totalAmount, 0)),
          c.subscriptions.length,
          c.savedSuburb ?? '',
          c.savedState ?? '',
          c.savedPostcode ?? '',
          day(c.createdAt),
        ]),
    );
  }

  private async enquiries(createdAt: { gte?: Date; lt?: Date }): Promise<string> {
    const rows = await this.prisma.inquiry.findMany({
      where: Object.keys(createdAt).length ? { createdAt } : {},
      include: { allocations: { where: { status: 'ACTIVE' } } },
      orderBy: { createdAt: 'asc' },
    });
    return toCsv(
      ['Reference', 'Date', 'Type', 'Stage', 'Company', 'Contact', 'Email', 'Phone', 'Country', 'Location', 'Lots', 'Bags wanted', 'Kg per month', 'Bags allocated', 'Message'],
      rows.map((r) => [
        r.reference,
        day(r.createdAt),
        INQUIRY_TYPE_LABEL[r.type as InquiryType],
        INQUIRY_STAGE_LABEL[r.stage as InquiryStageId],
        r.company,
        r.contactName,
        r.email,
        r.phone ?? '',
        r.country,
        r.location ?? '',
        r.lotCodes.join(' '),
        r.volumeBags ?? '',
        r.monthlyKg ?? '',
        r.allocations.reduce((n, a) => n + a.bags, 0),
        r.message ?? '',
      ]),
    );
  }

  /** Mailchimp's import takes "Email Address" as the column name. */
  private async newsletter(): Promise<string> {
    const rows = await this.prisma.newsletterSignup.findMany({ where: { unsubscribedAt: null }, orderBy: { createdAt: 'asc' } });
    return toCsv(['Email Address', 'Signed up', 'Source'], rows.map((r) => [r.email, day(r.createdAt), r.source ?? '']));
  }
}
