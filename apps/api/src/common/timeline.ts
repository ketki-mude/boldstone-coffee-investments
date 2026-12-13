import { type Money, type TimelineEntry, formatMoney } from '@boldstone/shared';
import { describeActor } from './actor.js';

interface AuditRow {
  actorId: string;
  action: string;
  data: unknown;
  createdAt: Date;
}

const ORDER_STATUS_WORDS: Record<string, string> = {
  paid: 'New',
  roasting: 'Roasting',
  packed: 'Packed',
  out_for_delivery: 'Shipped',
  'out-for-delivery': 'Shipped',
  delivered: 'Delivered',
};

/** Audit log rows → plain sentences for an order's or enquiry's timeline. */
export function toTimeline(rows: AuditRow[], currency: Money['currency'] = 'AUD'): TimelineEntry[] {
  const aud = (n: unknown) => formatMoney({ amount: Number(n ?? 0), currency });
  return rows
    .map((row): TimelineEntry | null => {
      const d = (row.data ?? {}) as Record<string, unknown>;
      const what = ((): string | null => {
        switch (row.action) {
          case 'order.created':
            return `Order placed (${aud(d.total)})`;
          case 'payment.created':
            return 'Payment started';
          case 'payment.confirmed':
            return 'Payment received';
          case 'payment.failed':
            return `Payment failed${d.reason ? `: ${String(d.reason)}` : ''}`;
          case 'payment.refunded':
            return `Refunded ${aud(d.refunded)}${d.full ? ' (full refund)' : ''}${d.reason ? `: ${String(d.reason)}` : ''}`;
          case 'order.status_changed':
            return `Moved to ${ORDER_STATUS_WORDS[String(d.to)] ?? String(d.to)}`;
          case 'order.shipped':
            return `Shipped with ${String(d.carrier)}${d.trackingNumber ? ` · ${String(d.trackingNumber)}` : ''}`;
          case 'order.cancelled':
            return `Cancelled${d.reason ? `: ${String(d.reason)}` : ''}`;
          case 'order.address_changed':
            return 'Delivery address changed';
          case 'order.replacement_sent':
            return `Replacement ${String(d.replacementNumber)} created${d.reason ? `: ${String(d.reason)}` : ''}`;
          case 'order.replacement_created':
            return `Free replacement for ${String(d.originalNumber)}`;
          case 'order.email_resent':
            return `Email resent: ${String(d.template)}`;
          case 'order.expired':
            return 'Cancelled automatically: not paid within an hour';
          case 'inquiry.created':
            return 'Enquiry received';
          case 'inquiry.stage_changed':
            return `Stage changed to ${String(d.label ?? d.to)}`;
          case 'lot.allocated':
            return `${String(d.bags)} bags of ${String(d.lotCode)} allocated`;
          case 'lot.allocation_cancelled':
            return `Allocation of ${String(d.bags)} bags of ${String(d.lotCode)} cancelled`;
          default:
            return null;
        }
      })();
      return what ? { at: row.createdAt.toISOString(), who: describeActor(row.actorId), what } : null;
    })
    .filter((e): e is TimelineEntry => e !== null);
}
