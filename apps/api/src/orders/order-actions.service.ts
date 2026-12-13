import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  type DeliveryAddress,
  type NoteEntity,
  ORDER_FLOW,
  type PackResult,
  formatMoney,
  money,
  trackingUrl,
} from '@boldstone/shared';
import { Prisma } from '../generated/prisma/client.js';
import type { Actor } from '../common/actor.js';
import { todayLocal, isoToDbDate } from '../common/dates.js';
import { nextNumber } from '../common/numbering.js';
import { AuditService } from '../audit/audit.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payments/payment-provider.js';
import { PaymentsService } from '../payments/payments.service.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import {
  type StaffMove,
  canMove,
  canShip,
  customerCanCancel,
  customerCanEditAddress,
  refundProblem,
  refundable,
  staffCanCancel,
  staffCanEditAddress,
} from './order-rules.js';
import { ORDER_LIST_INCLUDE, type OrderRow, orderStatus } from './order-views.js';

const STATUS_FIELD: Record<StaffMove, 'paidAt' | 'roastedAt' | 'packedAt' | 'deliveredAt'> = {
  paid: 'paidAt',
  roasting: 'roastedAt',
  packed: 'packedAt',
  delivered: 'deliveredAt',
};

type Who = 'staff' | 'customer';

/**
 * Everything that changes an order after checkout: moving it through roasting, packing and shipping,
 * cancelling (with a refund), part refunds, replacements and address changes.
 * Used by the admin and by customers' own accounts, with different rules for each.
 */
@Injectable()
export class OrderActionsService {
  private readonly logger = new Logger(OrderActionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
    private readonly payments: PaymentsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async find(number: string): Promise<OrderRow> {
    const row = await this.prisma.order.findUnique({ where: { number: number.trim().toUpperCase() }, include: ORDER_LIST_INCLUDE });
    if (!row) throw new NotFoundException(`No order ${number}`);
    return row;
  }

  /** Bulk: New → Roasting, Roasting → Packed, Shipped → Delivered (and one step back for mistakes). */
  async move(numbers: string[], to: StaffMove, actor: Actor, now = new Date()): Promise<PackResult> {
    const result: PackResult = { packed: [], missingTrace: [] };
    for (const number of [...new Set(numbers)]) {
      const order = await this.find(number);
      const from = orderStatus(order);
      if (!canMove(from, to)) {
        throw new BadRequestException(`${order.number} is ${from.replace(/-/g, ' ')} and can't be moved to ${to}.`);
      }
      const forward = ORDER_FLOW.indexOf(to) > ORDER_FLOW.indexOf(from);
      await this.prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          // Forward: stamp the new step. Back (fixing a mistake): clear the step we're leaving.
          data: forward
            ? { status: to, [STATUS_FIELD[to]]: now }
            : { status: to, [STATUS_FIELD[from as StaffMove]]: null },
        });
        if (to === 'packed') {
          const missing = await this.assignTraceCodes(tx, order, now);
          result.missingTrace.push(...missing);
        }
        await this.audit.record(
          { actor, action: 'order.status_changed', entity: 'Order', entityId: order.id, data: { from, to } },
          tx,
        );
      });
      if (to === 'packed') result.packed.push(order.number);
    }
    return result;
  }

  async ship(number: string, input: { carrier: string; trackingNumber?: string }, actor: Actor, now = new Date()): Promise<PackResult> {
    const order = await this.find(number);
    const from = orderStatus(order);
    if (!canShip(from)) throw new BadRequestException(`${order.number} is ${from.replace(/-/g, ' ')} and can't be shipped.`);
    const carrier = input.carrier.trim();
    const trackingNumber = input.trackingNumber?.trim() || null;
    const missingTrace = await this.prisma.$transaction(async (tx) => {
      const missing = order.packedAt ? [] : await this.assignTraceCodes(tx, order, now);
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'out_for_delivery', shippedAt: now, packedAt: order.packedAt ?? now, carrier, trackingNumber },
      });
      await this.audit.record(
        { actor, action: 'order.shipped', entity: 'Order', entityId: order.id, data: { carrier, trackingNumber } },
        tx,
      );
      return missing;
    });
    await this.notifications.send({
      channel: 'email',
      to: order.customer.email,
      template: 'order.shipped',
      data: { orderNumber: order.number, carrier, trackingNumber, trackingUrl: trackingUrl(carrier, trackingNumber) },
    });
    return { packed: [order.number], missingTrace };
  }

  /**
   * Cancel an order. Unpaid: the payment is called off and the stock released.
   * Paid but not shipped: everything paid is refunded and the bags go back into stock.
   * Subscriptions started by this order are cancelled too.
   */
  async cancel(number: string, reason: string, actor: Actor, who: Who, now = new Date()): Promise<{ refunded: number }> {
    const order = await this.find(number);
    const status = orderStatus(order);
    const allowed = who === 'staff' ? staffCanCancel(status) : customerCanCancel(status) && order.source !== 'ADMIN';
    if (!allowed) {
      throw new BadRequestException(
        who === 'customer'
          ? 'This order is already being prepared, so it can’t be cancelled online. Please contact us.'
          : `${order.number} is ${status.replace(/-/g, ' ')} and can't be cancelled. Use a refund instead.`,
      );
    }

    // Money first, outside the database transaction. If the refund fails, nothing changes.
    let refunded = 0;
    if (status === 'awaiting-payment') {
      for (const p of order.payments.filter((p) => p.status === 'PENDING')) {
        const outcome = await this.provider.cancelPayment(p.reference);
        if (outcome === 'already-paid') {
          throw new ConflictException('The payment has just gone through. Refresh the page, then cancel again to refund it.');
        }
      }
    } else {
      const amount = refundable(order.payments);
      if (amount > 0) {
        refunded = await this.sendRefund(order, amount, reason || 'Order cancelled', actor);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'cancelled', cancelledAt: now, cancelReason: reason || null },
      });
      if (status === 'awaiting-payment') {
        await this.inventory.releaseReservations(tx, order.id, actor.id, reason || 'Order cancelled');
        await tx.payment.updateMany({ where: { orderId: order.id, status: 'PENDING' }, data: { status: 'CANCELLED' } });
      } else {
        for (const line of order.lines) {
          await this.inventory.adjust(tx, line.variantId, line.quantity, actor.id, `Order ${order.number} cancelled: bags back in stock`, order.id);
        }
      }
      await tx.subscription.updateMany({
        where: { originOrderId: order.id, status: { not: 'CANCELLED' } },
        data: { status: 'CANCELLED' },
      });
      await this.audit.record(
        { actor, action: 'order.cancelled', entity: 'Order', entityId: order.id, data: { reason, by: who, refunded } },
        tx,
      );
    });

    if (status !== 'awaiting-payment') {
      await this.notifications.send({
        channel: 'email',
        to: order.customer.email,
        template: 'order.cancelled',
        data: { orderNumber: order.number, refunded: refunded ? formatMoney(money(refunded, order.currency)) : null },
      });
    }
    return { refunded };
  }

  /** Part (or full) refund without cancelling, e.g. one damaged bag. */
  async refund(number: string, amount: number, reason: string, actor: Actor): Promise<{ refunded: number }> {
    const order = await this.find(number);
    const problem = refundProblem(amount, order.payments);
    if (problem) throw new BadRequestException(problem);
    const refunded = await this.sendRefund(order, amount, reason, actor);
    return { refunded };
  }

  /** Free replacement for a lost or damaged parcel: same bags, $0, starts as New. */
  async replacement(number: string, reason: string, actor: Actor, now = new Date()): Promise<{ number: string }> {
    const order = await this.find(number);
    const status = orderStatus(order);
    if (status === 'awaiting-payment' || status === 'cancelled') {
      throw new BadRequestException('Replacements are for orders that were paid for.');
    }
    const created = await this.prisma.$transaction(
      async (tx) => {
        const variantIds = order.lines.map((l) => l.variantId);
        await this.inventory.lockVariants(tx, variantIds);
        const available = await this.inventory.availableByVariant(variantIds, tx);
        const short = order.lines.filter((l) => (available.get(l.variantId) ?? 0) < l.quantity);
        if (short.length) {
          throw new ConflictException(
            `Not enough stock for: ${short.map((l) => `${l.productName} ${l.weightGrams} g`).join(', ')}. Add stock first.`,
          );
        }
        const newNumber = await nextNumber(tx, 'BS', now);
        const replacement = await tx.order.create({
          data: {
            number: newNumber,
            customerId: order.customerId,
            source: 'ADMIN',
            status: 'paid',
            paidAt: now,
            currency: order.currency,
            subtotalAmount: 0,
            discountAmount: 0,
            deliveryFeeAmount: 0,
            totalAmount: 0,
            paymentMethod: order.paymentMethod,
            deliveryZone: order.deliveryZone,
            deliveryLine1: order.deliveryLine1,
            deliverySuburb: order.deliverySuburb,
            deliveryState: order.deliveryState,
            deliveryPostcode: order.deliveryPostcode,
            deliveryDirections: order.deliveryDirections,
            replacementForId: order.id,
            lines: {
              create: order.lines.map((l) => ({
                variantId: l.variantId,
                sku: l.sku,
                productName: l.productName,
                weightGrams: l.weightGrams,
                grind: l.grind,
                quantity: l.quantity,
                unitPriceAmount: 0,
                discountAmount: 0,
                lineTotalAmount: 0,
                purchase: 'one_time',
              })),
            },
          },
        });
        const items = order.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
        await this.inventory.reserve(tx, replacement.id, items, actor.id);
        await this.inventory.convertReservationsToSale(tx, replacement.id, actor.id);
        await this.audit.record(
          { actor, action: 'order.replacement_sent', entity: 'Order', entityId: order.id, data: { replacementNumber: newNumber, reason } },
          tx,
        );
        await this.audit.record(
          { actor, action: 'order.replacement_created', entity: 'Order', entityId: replacement.id, data: { originalNumber: order.number, reason } },
          tx,
        );
        return { number: newNumber, items };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15_000 },
    );
    await this.inventory.alertIfLow(created.items);
    return { number: created.number };
  }

  async changeAddress(number: string, address: DeliveryAddress, actor: Actor, who: Who): Promise<void> {
    const order = await this.find(number);
    const status = orderStatus(order);
    const allowed = who === 'staff' ? staffCanEditAddress(status) : customerCanEditAddress(status);
    if (!allowed) {
      throw new BadRequestException(
        who === 'customer' ? 'Your order is already packed, so please contact us to change the address.' : 'This order has already left.',
      );
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          deliveryLine1: address.line1.trim(),
          deliverySuburb: address.suburb.trim(),
          deliveryState: address.state,
          deliveryPostcode: address.postcode.trim(),
          deliveryDirections: address.directions?.trim() || null,
        },
      });
      await this.audit.record({ actor, action: 'order.address_changed', entity: 'Order', entityId: order.id, data: { by: who } }, tx);
    });
  }

  async resendEmail(number: string, template: 'order.received' | 'order.shipped', actor: Actor): Promise<void> {
    const order = await this.find(number);
    if (template === 'order.shipped' && !order.shippedAt) throw new BadRequestException('This order hasn’t been shipped yet.');
    if (template === 'order.received' && !order.paidAt) throw new BadRequestException('This order hasn’t been paid yet.');
    await this.notifications.send({
      channel: 'email',
      to: order.customer.email,
      template,
      data:
        template === 'order.shipped'
          ? { orderNumber: order.number, carrier: order.carrier, trackingNumber: order.trackingNumber, trackingUrl: trackingUrl(order.carrier, order.trackingNumber) }
          : { orderNumber: order.number, total: formatMoney(money(order.totalAmount, order.currency)), firstName: order.customer.fullName.split(' ')[0] },
    });
    await this.audit.record({ actor, action: 'order.email_resent', entity: 'Order', entityId: order.id, data: { template } });
  }

  async addNote(entity: NoteEntity, entityId: string, staffId: string, body: string): Promise<void> {
    const text = body.trim();
    if (!text) throw new BadRequestException('Write something first.');
    await this.prisma.staffNote.create({ data: { entity, entityId, staffId, body: text.slice(0, 4000) } });
  }

  /** Refund through the gateway, then record it straight away (the webhook will confirm the same total). */
  private async sendRefund(order: OrderRow, amount: number, reason: string, actor: Actor): Promise<number> {
    let left = amount;
    for (const p of order.payments.filter((p) => p.status === 'SUCCEEDED' || p.status === 'REFUNDED')) {
      const available = p.amount - p.refundedAmount;
      if (left <= 0 || available <= 0) continue;
      const part = Math.min(left, available);
      try {
        await this.provider.refund(p.reference, part, `refund-${p.id}-${p.refundedAmount}-${part}`);
      } catch (err) {
        this.logger.error(`Refund on ${p.reference} failed: ${(err as Error).message}`);
        throw new BadGatewayException(`The refund didn’t go through: ${(err as Error).message}`);
      }
      await this.payments.recordRefund(p.reference, p.refundedAmount + part, actor, { reason });
      left -= part;
    }
    const refunded = amount - left;
    if (refunded > 0) {
      await this.notifications.send({
        channel: 'email',
        to: order.customer.email,
        template: 'order.refunded',
        data: { orderNumber: order.number, amount: formatMoney(money(refunded, order.currency)), reason },
      });
    }
    return refunded;
  }

  /**
   * Give each line the trace code of the most recent roast of that coffee and size.
   * Lines with no roast recorded are reported back so staff can record one.
   */
  private async assignTraceCodes(tx: Tx, order: OrderRow, now: Date): Promise<PackResult['missingTrace']> {
    const missing: PackResult['missingTrace'] = [];
    const today = isoToDbDate(todayLocal(now));
    for (const line of order.lines) {
      if (line.traceCode) continue;
      const variant = await tx.productVariant.findUnique({ where: { id: line.variantId }, include: { product: true } });
      const trace = variant
        ? await tx.traceRecord.findFirst({
            where: { productSlug: variant.product.slug, weightGrams: line.weightGrams, isSample: false, roastedOn: { lte: today } },
            orderBy: [{ roastedOn: 'desc' }, { createdAt: 'desc' }],
          })
        : null;
      if (trace) await tx.orderLine.update({ where: { id: line.id }, data: { traceCode: trace.code } });
      else missing.push({ orderNumber: order.number, productName: line.productName, weightGrams: line.weightGrams });
    }
    return missing;
  }
}
