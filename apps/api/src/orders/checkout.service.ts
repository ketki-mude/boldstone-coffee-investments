import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import {
  type CartLine,
  type CheckoutRequest,
  type OrderConfirmation,
  nextChargeDate,
  priceCart,
  toIsoDate,
} from '@boldstone/shared';
import { Prisma } from '../generated/prisma/client.js';
import type { SubscriptionFrequency as DbFrequency } from '../generated/prisma/enums.js';
import { type Actor, customerActor } from '../common/actor.js';
import { isoToDbDate } from '../common/dates.js';
import { toDb } from '../common/enum-map.js';
import { nextNumber } from '../common/numbering.js';
import { AuditService } from '../audit/audit.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import type { SignedInCustomer } from '../auth/session.service.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payments/payment-provider.js';
import { PaymentsService } from '../payments/payments.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { describeShortfall, findShortfalls, normaliseLines, validateLines } from './checkout.rules.js';

interface PlacedOrder {
  orderId: string;
  orderNumber: string;
  customerId: string;
  providerCustomerId: string | null;
  startsSubscription: boolean;
  confirmation: Omit<OrderConfirmation, 'nextStep'>;
}

/**
 * Checkout = re-price on the server, check and reserve stock, create the order and any
 * subscriptions in ONE transaction, then start the payment with the active provider.
 *
 * The provider call happens after the transaction commits so a slow gateway never holds
 * database locks. If the provider fails, the order is cancelled and the stock released.
 */
@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
    private readonly payments: PaymentsService,
    private readonly audit: AuditService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  /**
   * Guests can buy one-off bags. Subscriptions need a signed-in customer, so they can
   * skip, pause, cancel and update their card later. A signed-in order always goes on
   * the account's email, whatever was typed in the form.
   */
  async checkout(request: CheckoutRequest, now: Date = new Date(), signedIn?: SignedInCustomer | null): Promise<OrderConfirmation> {
    const lines = normaliseLines(request.lines);
    if (!signedIn && lines.some((l) => l.purchase === 'subscription')) {
      throw new UnauthorizedException({
        message: ['Please sign in with Google to start a subscription, so you can skip, pause or cancel it later.'],
        error: 'Sign in needed',
      });
    }
    const email = (signedIn?.email ?? request.customer.email).trim().toLowerCase();
    const actor = customerActor(email);

    const placed = await this.placeOrder(request, lines, email, actor, now);

    // Start the payment outside the transaction.
    let instructions: string;
    let clientSecret: string | undefined;
    try {
      const intent = await this.provider.createPayment({
        orderId: placed.orderId,
        orderNumber: placed.orderNumber,
        amount: placed.confirmation.total,
        method: request.payment,
        customer: {
          fullName: request.customer.fullName,
          email,
          phone: request.customer.phone,
          providerCustomerId: placed.providerCustomerId,
        },
        saveMethodForRenewals: placed.startsSubscription,
      });
      if (intent.providerCustomerId && intent.providerCustomerId !== placed.providerCustomerId) {
        await this.prisma.customer.update({
          where: { id: placed.customerId },
          data: { stripeCustomerId: intent.providerCustomerId },
        });
      }
      await this.payments.recordIntent(placed.orderId, request.payment, placed.confirmation.total, intent, actor);
      instructions = intent.instructions;
      clientSecret = intent.clientSecret;
    } catch (err) {
      this.logger.error(`Payment start failed for ${placed.orderNumber}: ${(err as Error).message}`);
      await this.cancel(placed.orderId, actor, 'Payment could not be started');
      throw new BadGatewayException('We could not start your payment, so the order was not placed. Please try again.');
    }

    // The "order received" email goes out when the payment is confirmed (PaymentsService.confirm).
    return { ...placed.confirmation, nextStep: instructions, ...(clientSecret ? { paymentClientSecret: clientSecret } : {}) };
  }

  private async placeOrder(
    request: CheckoutRequest,
    lines: CartLine[],
    email: string,
    actor: Actor,
    now: Date,
  ): Promise<PlacedOrder> {
    return this.prisma.$transaction(
      async (tx) => {
        // 1. Lock the variants we're about to sell, then read prices and stock inside the lock.
        const pre = await this.catalog.snapshot(tx);
        const problems = validateLines(lines, pre.products);
        if (problems.length) throw new BadRequestException({ message: problems, error: 'Invalid cart' });

        const variantIds = lines.map((l) => pre.variantIdBySku.get(l.sku)!);
        await this.inventory.lockVariants(tx, variantIds);
        const { products, variantIdBySku } = await this.catalog.snapshot(tx);

        const availableBySku = new Map<string, number>();
        for (const p of products) for (const v of p.variants) availableBySku.set(v.sku, v.stock);
        const shortfalls = findShortfalls(lines, products, availableBySku);
        if (shortfalls.length) {
          throw new ConflictException({
            message: shortfalls.map(describeShortfall),
            error: 'Not enough stock',
            shortfalls,
          });
        }

        // 2. Price on the server — never trust prices from the browser.
        const totals = priceCart(lines, products, request.delivery.zone);

        // 3. Customer, order, lines.
        const address = {
          deliveryLine1: request.delivery.line1.trim(),
          deliverySuburb: request.delivery.suburb.trim(),
          deliveryState: request.delivery.state,
          deliveryPostcode: request.delivery.postcode.trim(),
          deliveryDirections: request.delivery.directions?.trim() || null,
        };
        // Remember the address for next time (shown in My details and prefilled at checkout).
        const saved = {
          savedLine1: address.deliveryLine1,
          savedSuburb: address.deliverySuburb,
          savedState: address.deliveryState,
          savedPostcode: address.deliveryPostcode,
          savedDirections: address.deliveryDirections,
        };
        const details = { fullName: request.customer.fullName.trim(), phone: request.customer.phone.trim(), ...saved };
        const customer = await tx.customer.upsert({
          where: { email },
          create: { email, ...details },
          update: details,
        });

        const orderNumber = await nextNumber(tx, 'BS', now);
        const order = await tx.order.create({
          data: {
            number: orderNumber,
            customerId: customer.id,
            source: 'CHECKOUT',
            currency: totals.total.currency,
            subtotalAmount: totals.subtotal.amount,
            discountAmount: totals.discount.amount,
            deliveryFeeAmount: totals.deliveryFee.amount,
            totalAmount: totals.total.amount,
            paymentMethod: toDb(request.payment),
            deliveryZone: toDb(request.delivery.zone),
            ...address,
            giftMessage: request.giftMessage?.trim() || null,
            businessName: request.business?.companyName.trim() || null,
            businessTin: request.business?.abn?.replace(/\s/g, '') || null,
            invoiceRequested: request.business?.invoice ?? false,
            lines: {
              create: totals.lines.map((pl) => ({
                variantId: variantIdBySku.get(pl.variant.sku)!,
                sku: pl.variant.sku,
                productName: pl.product.name,
                weightGrams: pl.variant.weightGrams,
                grind: toDb(pl.line.grind),
                quantity: pl.line.quantity,
                unitPriceAmount: pl.unitPrice.amount,
                discountAmount: pl.discount.amount,
                lineTotalAmount: pl.lineTotal.amount - pl.discount.amount,
                purchase: toDb(pl.line.purchase),
                frequency: pl.line.frequency ? toDb<DbFrequency>(pl.line.frequency) : null,
              })),
            },
          },
        });

        // 4. Hold the stock (ledger).
        await this.inventory.reserve(
          tx,
          order.id,
          totals.lines.map((pl) => ({ variantId: variantIdBySku.get(pl.variant.sku)!, quantity: pl.line.quantity })),
          actor.id,
        );

        // 5. Subscriptions — first box ships with this order, renewals charge 2 days before month end.
        let firstSubscription: OrderConfirmation['subscription'];
        for (const pl of totals.lines.filter((l) => l.line.purchase === 'subscription')) {
          const frequency = pl.line.frequency!;
          const chargeOn = toIsoDate(nextChargeDate(now, frequency));
          const sub = await tx.subscription.create({
            data: {
              customerId: customer.id,
              variantId: variantIdBySku.get(pl.variant.sku)!,
              grind: toDb(pl.line.grind),
              quantity: pl.line.quantity,
              frequency: toDb(frequency),
              nextChargeOn: isoToDbDate(chargeOn),
              discountPct: pl.product.subscriptionDiscountPct,
              paymentMethod: toDb(request.payment),
              deliveryZone: toDb(request.delivery.zone),
              ...address,
              originOrderId: order.id,
              cycles: { create: { chargeOn: isoToDbDate(chargeOn), status: 'SCHEDULED' } },
            },
          });
          firstSubscription ??= { frequency, nextChargeOn: chargeOn };
          await this.audit.record(
            {
              actor,
              action: 'subscription.created',
              entity: 'Subscription',
              entityId: sub.id,
              data: { sku: pl.variant.sku, frequency, nextChargeOn: chargeOn, orderNumber },
            },
            tx,
          );
        }

        await this.audit.record(
          {
            actor,
            action: 'order.created',
            entity: 'Order',
            entityId: order.id,
            data: {
              orderNumber,
              total: totals.total.amount,
              currency: totals.total.currency,
              business: request.business ? { name: request.business.companyName, invoice: request.business.invoice } : undefined,
              lines: totals.lines.map((pl) => ({ sku: pl.variant.sku, qty: pl.line.quantity, purchase: pl.line.purchase })),
            },
          },
          tx,
        );

        return {
          orderId: order.id,
          orderNumber,
          customerId: customer.id,
          providerCustomerId: customer.stripeCustomerId,
          startsSubscription: firstSubscription !== undefined,
          confirmation: {
            orderNumber,
            status: 'awaiting-payment',
            subtotal: totals.subtotal,
            deliveryFee: totals.deliveryFee,
            discount: totals.discount,
            total: totals.total,
            payment: request.payment,
            ...(firstSubscription ? { subscription: firstSubscription } : {}),
          },
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15_000 },
    );
  }

  /** Cancel an unpaid order: release its stock and cancel subscriptions it created. */
  async cancel(orderId: string, actor: Actor, reason: string, action = 'order.cancelled'): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: 'cancelled', cancelledAt: new Date(), cancelReason: reason },
      });
      await tx.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'CANCELLED' } });
      await this.inventory.releaseReservations(tx, orderId, actor.id, reason);
      await tx.subscription.updateMany({ where: { originOrderId: orderId }, data: { status: 'CANCELLED' } });
      await this.audit.record({ actor, action, entity: 'Order', entityId: orderId, data: { reason } }, tx);
    });
  }
}
