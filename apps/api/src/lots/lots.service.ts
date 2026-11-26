import { Injectable, NotFoundException } from '@nestjs/common';
import type { GreenLot } from '@boldstone/shared';
import type { Prisma } from '../generated/prisma/client.js';
import type { LotStatus as DbLotStatus } from '../generated/prisma/enums.js';
import { toDb } from '../common/enum-map.js';
import { type Db, PrismaService } from '../prisma/prisma.service.js';
import type { ListLotsQuery } from './list-lots.query.js';
import { LOT_STATUS_ORDER, toSharedLot } from './lot.mapper.js';

@Injectable()
export class LotsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(filters: ListLotsQuery = {}, db: Db = this.prisma): Promise<GreenLot[]> {
    const where: Prisma.GreenLotWhereInput = {
      ...(filters.species ? { species: filters.species } : {}),
      ...(filters.process ? { process: filters.process } : {}),
      ...(filters.status ? { status: toDb<DbLotStatus>(filters.status) } : {}),
    };
    const rows = await db.greenLot.findMany({ where, orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }] });
    return rows
      .map(toSharedLot)
      .sort((a, b) => LOT_STATUS_ORDER.indexOf(a.status) - LOT_STATUS_ORDER.indexOf(b.status));
  }

  async get(code: string, db: Db = this.prisma): Promise<GreenLot> {
    const row = await db.greenLot.findUnique({ where: { code } });
    if (!row) throw new NotFoundException(`No green coffee lot with code "${code}"`);
    return toSharedLot(row);
  }

  async findMany(codes: string[], db: Db = this.prisma): Promise<GreenLot[]> {
    if (codes.length === 0) return [];
    const rows = await db.greenLot.findMany({ where: { code: { in: codes } } });
    return rows.map(toSharedLot);
  }
}
