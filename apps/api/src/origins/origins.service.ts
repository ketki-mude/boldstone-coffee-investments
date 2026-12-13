import { Injectable, NotFoundException } from '@nestjs/common';
import type { Farm, FarmType, Region, Species } from '@boldstone/shared';
import type { Farm as DbFarm, Region as DbRegion } from '../generated/prisma/client.js';
import { fromDb } from '../common/enum-map.js';
import { PrismaService } from '../prisma/prisma.service.js';

export function toSharedRegion(r: DbRegion): Region {
  return {
    id: r.id,
    name: r.name,
    district: r.district,
    lat: r.lat,
    lon: r.lon,
    altitudeM: [r.altitudeMin, r.altitudeMax],
    species: r.species as Species[],
    summary: r.summary,
  };
}

export function toSharedFarm(f: DbFarm): Farm {
  return {
    id: f.id,
    name: f.name,
    type: fromDb<FarmType>(f.type),
    regionId: f.regionId,
    lat: f.lat,
    lon: f.lon,
    ...(f.acres != null ? { acres: f.acres } : {}),
    ...(f.altitudeMin != null && f.altitudeMax != null ? { altitudeM: [f.altitudeMin, f.altitudeMax] as [number, number] } : {}),
    ...(f.producers != null ? { producers: f.producers } : {}),
    ...(f.grownBy ? { grownBy: f.grownBy } : {}),
    species: f.species as Species[],
    shadeTrees: f.shadeTrees,
    practices: f.practices,
    summary: f.summary,
    story: f.story,
    isSample: f.isSample,
  };
}

@Injectable()
export class OriginsService {
  constructor(private readonly prisma: PrismaService) {}

  async listRegions(): Promise<Region[]> {
    const rows = await this.prisma.region.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
    return rows.map(toSharedRegion);
  }

  async listFarms(): Promise<Farm[]> {
    const rows = await this.prisma.farm.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
    return rows.map(toSharedFarm);
  }

  async getFarm(id: string): Promise<Farm> {
    const row = await this.prisma.farm.findUnique({ where: { id } });
    if (!row) throw new NotFoundException(`No farm with id "${id}"`);
    return toSharedFarm(row);
  }
}
