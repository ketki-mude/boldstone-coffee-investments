import { Injectable, NotFoundException } from '@nestjs/common';
import type { TraceRecord } from '@boldstone/shared';
import { dbDateToIso } from '../common/dates.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TraceService {
  constructor(private readonly prisma: PrismaService) {}

  /** What a customer sees after scanning the QR code on a bag. */
  async get(code: string): Promise<TraceRecord> {
    const row = await this.prisma.traceRecord.findUnique({
      where: { code: code.trim().toUpperCase() },
      include: { events: { orderBy: [{ sortOrder: 'asc' }, { date: 'asc' }] } },
    });
    if (!row) throw new NotFoundException(`We couldn't find a bag with code "${code}". Check the code printed under the QR.`);
    return {
      code: row.code,
      productSlug: row.productSlug,
      lotCode: row.lotCode,
      farmId: row.farmId,
      roastBatch: row.roastBatchCode,
      roastedOn: dbDateToIso(row.roastedOn),
      bestBefore: dbDateToIso(row.bestBefore),
      weightGrams: row.weightGrams,
      events: row.events.map((e) => ({
        date: dbDateToIso(e.date),
        stage: e.stage,
        title: e.title,
        place: e.place,
        detail: e.detail,
      })),
      isSample: row.isSample,
    };
  }
}
