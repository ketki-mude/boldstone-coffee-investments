import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AdminOrdersService } from './admin-orders.service.js';

describe('To roast', () => {
  it('adds up bags per coffee, size and grind across New orders', async () => {
    const line = (orderId: string, productId: string, name: string, weightGrams: number, grind: string, quantity: number) => ({
      orderId,
      weightGrams,
      grind,
      quantity,
      variant: { productId, product: { name } },
    });
    const prisma = {
      orderLine: {
        findMany: async () => [
          line('o1', 'p1', 'Legacy Coffee Estate', 250, 'whole_bean', 2),
          line('o2', 'p1', 'Legacy Coffee Estate', 250, 'whole_bean', 1),
          line('o2', 'p1', 'Legacy Coffee Estate', 250, 'ground', 1),
          line('o3', 'p2', 'Tooro', 1000, 'ground', 3),
        ],
      },
    } as unknown as PrismaService;
    const rows = await new AdminOrdersService(prisma).toRoast();
    expect(rows).toEqual([
      { productId: 'p1', productName: 'Legacy Coffee Estate', weightGrams: 250, grind: 'ground', bags: 1, orders: 1 },
      { productId: 'p1', productName: 'Legacy Coffee Estate', weightGrams: 250, grind: 'whole-bean', bags: 3, orders: 2 },
      { productId: 'p2', productName: 'Tooro', weightGrams: 1000, grind: 'ground', bags: 3, orders: 1 },
    ]);
  });
});
