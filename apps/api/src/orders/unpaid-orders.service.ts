import { Inject, Injectable, Logger } from '@nestjs/common';
import { SYSTEM_ACTORS } from '../common/actor.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payments/payment-provider.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CheckoutService } from './checkout.service.js';

export const UNPAID_ORDER_MINUTES = 60;

export interface ExpiryReport {
  expired: string[];
  /** Paid at the last moment, or the gateway wouldn't cancel: left for the webhook. */
  skipped: string[];
}

/**
 * Checkout holds stock while the customer pays. If an order is still unpaid after an hour,
 * we call off the payment with the gateway first (so it can't be paid later), then cancel the
 * order and release the stock. Orders that turn out to be paid are left alone.
 */
@Injectable()
export class UnpaidOrdersService {
  private readonly logger = new Logger(UnpaidOrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly checkout: CheckoutService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async expire(now: Date = new Date()): Promise<ExpiryReport> {
    const cutoff = new Date(now.getTime() - UNPAID_ORDER_MINUTES * 60_000);
    const stale = await this.prisma.order.findMany({
      where: { status: 'awaiting_payment', source: 'CHECKOUT', createdAt: { lt: cutoff } },
      include: { payments: true },
      orderBy: { createdAt: 'asc' },
    });
    const report: ExpiryReport = { expired: [], skipped: [] };

    for (const order of stale) {
      let ok = true;
      for (const payment of order.payments.filter((p) => p.status === 'PENDING')) {
        const outcome = await this.provider.cancelPayment(payment.reference);
        if (outcome !== 'cancelled') {
          ok = false;
          this.logger.warn(`${order.number}: payment ${payment.reference} is ${outcome}; leaving the order for the webhook`);
        }
      }
      if (!ok) {
        report.skipped.push(order.number);
        continue;
      }
      await this.checkout.cancel(order.id, SYSTEM_ACTORS.maintenanceWorker, 'Not paid within an hour', 'order.expired');
      report.expired.push(order.number);
    }
    if (stale.length) this.logger.log(`Unpaid orders: ${report.expired.length} cancelled, ${report.skipped.length} left`);
    return report;
  }
}
