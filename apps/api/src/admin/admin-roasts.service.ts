import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { type RoastLevel, type RoastView, company } from '@boldstone/shared';
import type { Actor } from '../common/actor.js';
import { dbDateToIso, isoToDbDate, todayLocal } from '../common/dates.js';
import { fromDb } from '../common/enum-map.js';
import { nextNumber } from '../common/numbering.js';
import { AuditService } from '../audit/audit.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { sizeLabel } from '../orders/order-rules.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface RoastInput {
  productId: string;
  lotCode?: string;
  roastedOn: string;
  bestBefore: string;
  greenKg: number;
  roastedKg?: number;
  notes?: string;
  /** Bags packed from this roast, per size in grams. Added to stock in the same step (optional). */
  bags?: Record<number, number>;
}

/**
 * Recording a roast is what gives real bags their trace code (the "bag code"). One roast batch →
 * one code per bag size, printed on the bag labels (QR to /trace/<code>). When orders are sent,
 * each bag gets the code of the latest roast of that coffee and size. If the team packs bags
 * from the roast straight away, the same step adds them to stock.
 */
@Injectable()
export class AdminRoastsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly inventory: InventoryService,
  ) {}

  async list(limit = 50): Promise<RoastView[]> {
    const batches = await this.prisma.roastBatch.findMany({
      where: { traceRecords: { some: { isSample: false } } },
      include: { traceRecords: { include: { product: true }, orderBy: { weightGrams: 'asc' } } },
      orderBy: [{ roastedOn: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });
    return batches.map((b) => this.view(b));
  }

  async get(code: string): Promise<RoastView> {
    const batch = await this.prisma.roastBatch.findUnique({
      where: { code },
      include: { traceRecords: { include: { product: true }, orderBy: { weightGrams: 'asc' } } },
    });
    if (!batch || batch.traceRecords.length === 0) throw new NotFoundException(`No roast ${code}`);
    return this.view(batch);
  }

  async create(input: RoastInput, actor: Actor, now = new Date()): Promise<RoastView> {
    const product = await this.prisma.product.findUnique({
      where: { id: input.productId },
      include: { variants: { where: { isActive: true } }, lot: true },
    });
    if (!product) throw new NotFoundException('No such coffee.');
    if (product.variants.length === 0) throw new BadRequestException('This coffee has no sizes on sale.');

    const lotCode = input.lotCode || product.lotCode;
    if (!lotCode) throw new BadRequestException('Pick the green lot you roasted.');
    const lot = await this.prisma.greenLot.findUnique({ where: { code: lotCode } });
    if (!lot) throw new BadRequestException(`No green lot ${lotCode}.`);
    const farmId = lot.farmId ?? product.farmId;
    if (!farmId) {
      throw new BadRequestException(
        'Link this coffee or its green lot to a farm first, so the trace code can show where it was grown.',
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.roastedOn) || input.roastedOn > todayLocal(now)) {
      throw new BadRequestException('Roast date must be today or earlier.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.bestBefore) || input.bestBefore <= input.roastedOn) {
      throw new BadRequestException('Best before must be after the roast date.');
    }
    if (!(input.greenKg > 0)) throw new BadRequestException('Enter the green coffee weight in kg.');
    const packed = Object.entries(input.bags ?? {})
      .map(([grams, bags]) => ({ grams: Number(grams), bags }))
      .filter((p) => p.bags !== 0);
    for (const p of packed) {
      if (!Number.isInteger(p.bags) || p.bags < 0 || p.bags > 10000) {
        throw new BadRequestException('Bags packed must be a whole number, 0 or more.');
      }
      if (!product.variants.some((v) => v.weightGrams === p.grams)) {
        throw new BadRequestException(`${product.name} isn't sold in ${sizeLabel(p.grams)}.`);
      }
    }

    const code = await this.prisma.$transaction(async (tx) => {
      const batchCode = await nextNumber(tx, 'RB', now);
      await tx.roastBatch.create({
        data: {
          code: batchCode,
          lotCode,
          roastedOn: isoToDbDate(input.roastedOn),
          roastLevel: product.roastLevel,
          greenKg: input.greenKg,
          roastedKg: input.roastedKg ?? null,
          notes: input.notes?.trim() || null,
        },
      });
      const sizes = [...new Set(product.variants.map((v) => v.weightGrams))].sort((a, b) => a - b);
      for (const grams of sizes) {
        const traceCode = await nextNumber(tx, 'BSK', now);
        await tx.traceRecord.create({
          data: {
            code: traceCode,
            productSlug: product.slug,
            lotCode,
            farmId,
            roastBatchCode: batchCode,
            roastedOn: isoToDbDate(input.roastedOn),
            bestBefore: isoToDbDate(input.bestBefore),
            weightGrams: grams,
            isSample: false,
            events: {
              create: [
                {
                  date: isoToDbDate(input.roastedOn),
                  stage: 'roasting',
                  title: 'Roasted',
                  place: company.roastery,
                  detail: `${product.name}, batch ${batchCode}, from green lot ${lotCode}.`,
                  sortOrder: 10,
                },
                {
                  date: isoToDbDate(input.roastedOn),
                  stage: 'packing',
                  title: 'Packed',
                  place: company.roastery,
                  detail: `${sizeLabel(grams)} bag, best before ${input.bestBefore}.`,
                  sortOrder: 11,
                },
              ],
            },
          },
        });
      }
      // Bags packed from this roast go into stock now.
      for (const p of packed) {
        const variant = product.variants.find((v) => v.weightGrams === p.grams)!;
        await this.inventory.receive(tx, variant.id, p.bags, actor.id, `From roast ${batchCode}`);
      }
      await this.audit.record(
        {
          actor,
          action: 'roast.recorded',
          entity: 'RoastBatch',
          entityId: batchCode,
          data: { productId: product.id, lotCode, roastedOn: input.roastedOn, bags: Object.fromEntries(packed.map((p) => [p.grams, p.bags])) },
        },
        tx,
      );
      return batchCode;
    });
    return this.get(code);
  }

  private view(b: {
    code: string;
    roastedOn: Date;
    lotCode: string | null;
    roastLevel: string;
    greenKg: number;
    roastedKg: number | null;
    notes: string | null;
    createdAt: Date;
    traceRecords: { code: string; weightGrams: number; bestBefore: Date; product: { id: string; name: string } }[];
  }): RoastView {
    const product = b.traceRecords[0]?.product;
    return {
      code: b.code,
      roastedOn: dbDateToIso(b.roastedOn),
      productId: product?.id ?? '',
      productName: product?.name ?? '',
      ...(b.lotCode ? { lotCode: b.lotCode } : {}),
      roastLevel: fromDb<RoastLevel>(b.roastLevel),
      greenKg: b.greenKg,
      ...(b.roastedKg !== null ? { roastedKg: b.roastedKg } : {}),
      ...(b.notes ? { notes: b.notes } : {}),
      traceCodes: b.traceRecords.map((t) => ({ code: t.code, weightGrams: t.weightGrams, bestBefore: dbDateToIso(t.bestBefore) })),
      createdAt: b.createdAt.toISOString(),
    };
  }
}
