import { Injectable } from '@nestjs/common';
import type { StockCounts } from '@boldstone/shared';
import { Prisma } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { type Db, PrismaService, type Tx } from '../prisma/prisma.service.js';

export interface StockRequest {
  variantId: string;
  quantity: number;
}

/**
 * Stock is a ledger. Every change is a row in InventoryMovement and available stock is the SUM of deltas.
 *
 *   RECEIVED  +n   roasted coffee packed and added to stock
 *   RESERVED  −n   held for an order that isn't paid yet
 *   RELEASED  +n   reservation given back (order cancelled, or converted to a sale)
 *   SOLD      −n   order paid — the reservation is released and recorded as a sale
 *   ADJUSTED  ±n   stock count corrections
 */
@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Received, sold, held, adjusted and left, per variant id — all from the ledger. */
  async countsByVariant(variantIds: string[], db: Db = this.prisma): Promise<Map<string, StockCounts>> {
    const result = new Map<string, StockCounts>(
      variantIds.map((id) => [id, { received: 0, sold: 0, held: 0, adjusted: 0, left: 0 }]),
    );
    if (variantIds.length === 0) return result;
    const rows = await db.inventoryMovement.groupBy({
      by: ['variantId', 'reason'],
      where: { variantId: { in: variantIds } },
      _sum: { delta: true },
    });
    for (const row of rows) {
      const c = result.get(row.variantId)!;
      const sum = row._sum.delta ?? 0;
      c.left += sum;
      if (row.reason === 'RECEIVED') c.received += sum;
      else if (row.reason === 'SOLD') c.sold += -sum;
      else if (row.reason === 'ADJUSTED') c.adjusted += sum;
      // RESERVED is negative and RELEASED positive: what's still held is −(RESERVED + RELEASED).
      else c.held -= sum;
    }
    return result;
  }

  /** Stock count correction: damaged bags, a recount, a return. */
  async adjust(db: Db, variantId: string, delta: number, actor: string, note: string, orderId?: string): Promise<void> {
    if (delta === 0) return;
    await db.inventoryMovement.create({
      data: { variantId, delta, reason: 'ADJUSTED', actor, note, ...(orderId ? { orderId } : {}) },
    });
  }

  /** Email staff when this sale took a size down to (or past) its low-stock level. */
  async alertIfLow(items: StockRequest[]): Promise<void> {
    const ids = [...new Set(items.map((i) => i.variantId))];
    if (ids.length === 0) return;
    const [available, variants] = await Promise.all([
      this.availableByVariant(ids),
      this.prisma.productVariant.findMany({ where: { id: { in: ids } }, include: { product: true } }),
    ]);
    for (const v of variants) {
      const left = available.get(v.id) ?? 0;
      const sold = items.filter((i) => i.variantId === v.id).reduce((n, i) => n + i.quantity, 0);
      if (left <= v.lowStockAt && left + sold > v.lowStockAt) {
        await this.notifications.alertStaff('orders', 'staff.low-stock', {
          productName: v.product.name,
          size: v.weightGrams >= 1000 ? `${v.weightGrams / 1000} kg` : `${v.weightGrams} g`,
          left: Math.max(left, 0),
        });
      }
    }
  }

  /** Available units per variant id (variants with no movements are 0). */
  async availableByVariant(variantIds: string[], db: Db = this.prisma): Promise<Map<string, number>> {
    const result = new Map<string, number>(variantIds.map((id) => [id, 0]));
    if (variantIds.length === 0) return result;
    const rows = await db.inventoryMovement.groupBy({
      by: ['variantId'],
      where: { variantId: { in: variantIds } },
      _sum: { delta: true },
    });
    for (const row of rows) result.set(row.variantId, row._sum.delta ?? 0);
    return result;
  }

  /**
   * Row-locks the variants for the rest of the transaction so two checkouts
   * can't sell the same last bag. Always lock in a stable order to avoid deadlocks.
   */
  async lockVariants(tx: Tx, variantIds: string[]): Promise<void> {
    const ids = [...new Set(variantIds)].sort();
    if (ids.length === 0) return;
    await tx.$queryRaw`SELECT id FROM "ProductVariant" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
  }

  async receive(db: Db, variantId: string, quantity: number, actor: string, note?: string): Promise<void> {
    await db.inventoryMovement.create({
      data: { variantId, delta: quantity, reason: 'RECEIVED', actor, note },
    });
  }

  async reserve(tx: Tx, orderId: string, items: StockRequest[], actor: string): Promise<void> {
    await tx.inventoryMovement.createMany({
      data: items.map((i) => ({
        variantId: i.variantId,
        delta: -i.quantity,
        reason: 'RESERVED' as const,
        orderId,
        actor,
      })),
    });
  }

  /** Net units currently reserved by an order (RESERVED minus RELEASED), per variant. */
  async openReservations(db: Db, orderId: string): Promise<Map<string, number>> {
    const rows = await db.inventoryMovement.groupBy({
      by: ['variantId', 'reason'],
      where: { orderId, reason: { in: ['RESERVED', 'RELEASED'] } },
      _sum: { delta: true },
    });
    const open = new Map<string, number>();
    for (const row of rows) {
      // RESERVED deltas are negative, RELEASED positive: open = −(sum).
      open.set(row.variantId, (open.get(row.variantId) ?? 0) - (row._sum.delta ?? 0));
    }
    for (const [k, v] of open) if (v <= 0) open.delete(k);
    return open;
  }

  /** Paid order: release the hold and record the sale. Net stock change is zero, but the ledger shows a sale. */
  async convertReservationsToSale(tx: Tx, orderId: string, actor: string): Promise<void> {
    const open = await this.openReservations(tx, orderId);
    if (open.size === 0) return;
    const data: Prisma.InventoryMovementCreateManyInput[] = [];
    for (const [variantId, qty] of open) {
      data.push({ variantId, delta: qty, reason: 'RELEASED', orderId, actor, note: 'Converted to sale' });
      data.push({ variantId, delta: -qty, reason: 'SOLD', orderId, actor });
    }
    await tx.inventoryMovement.createMany({ data });
  }

  /** Cancelled / unpaid order: give the reserved units back. */
  async releaseReservations(tx: Tx, orderId: string, actor: string, note: string): Promise<void> {
    const open = await this.openReservations(tx, orderId);
    if (open.size === 0) return;
    await tx.inventoryMovement.createMany({
      data: [...open].map(([variantId, qty]) => ({
        variantId,
        delta: qty,
        reason: 'RELEASED' as const,
        orderId,
        actor,
        note,
      })),
    });
  }
}
