import { describe, expect, it, vi } from 'vitest';
import type { PaymentProvider } from '../payments/payment-provider.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { CheckoutService } from './checkout.service.js';
import { UnpaidOrdersService } from './unpaid-orders.service.js';

describe('unpaid checkout orders', () => {
  const now = new Date('2026-12-13T12:00:00Z');
  const orders = [
    { id: 'o1', number: 'BS-2612-0010', payments: [{ status: 'PENDING', reference: 'pi_unpaid' }] },
    { id: 'o2', number: 'BS-2612-0011', payments: [{ status: 'PENDING', reference: 'pi_paid_late' }] },
  ];

  it('cancels the payment first, then the order; skips orders that were paid at the last moment', async () => {
    const findMany = vi.fn(async () => orders);
    const cancel = vi.fn(async () => undefined);
    const provider = {
      cancelPayment: vi.fn(async (ref: string) => (ref === 'pi_paid_late' ? 'already-paid' : 'cancelled')),
    } as unknown as PaymentProvider;
    const service = new UnpaidOrdersService(
      { order: { findMany } } as unknown as PrismaService,
      { cancel } as unknown as CheckoutService,
      provider,
    );

    const report = await service.expire(now);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'awaiting_payment', source: 'CHECKOUT', createdAt: { lt: new Date('2026-12-13T11:00:00Z') } },
      }),
    );
    expect(report).toEqual({ expired: ['BS-2612-0010'], skipped: ['BS-2612-0011'] });
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledWith('o1', expect.objectContaining({ id: 'worker:maintenance' }), 'Not paid within an hour', 'order.expired');
  });
});
