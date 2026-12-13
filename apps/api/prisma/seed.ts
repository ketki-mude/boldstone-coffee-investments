/**
 * Seeds the database with the shared placeholder data (packages/shared/src/fixtures).
 * Safe to re-run: regions and farms are upserted; opening stock is only added once per variant.
 * Coffees, sizes (prices) and green lots are only CREATED: once they exist, staff edit them in the
 * admin and a re-run must not undo that. To force the fixture values back (local development only):
 *
 *   npm run db:seed -w @boldstone/api
 *   SEED_OVERWRITE=true npm run db:seed -w @boldstone/api
 */
import 'dotenv/config';
import { farms, lots, products, regions, traceRecords } from '@boldstone/shared';
import type { Prisma } from '../src/generated/prisma/client.js';
import type { BrewMethod, FarmType, Grind, LotStatus, PriceType, RoastLevel } from '../src/generated/prisma/enums.js';
import { createPrismaClient } from '../src/prisma/prisma.service.js';
import { isoToDbDate } from '../src/common/dates.js';
import { toDb } from '../src/common/enum-map.js';

const prisma = createPrismaClient();
const ACTOR = { type: 'SYSTEM' as const, id: 'system:seed' };
const OVERWRITE = process.env.SEED_OVERWRITE === 'true';

/** "Batch R-2611-07 · 12 kg of green coffee · …" → 12 */
function greenKgFrom(detail?: string): number {
  const m = detail?.match(/(\d+(?:\.\d+)?) kg/);
  return m ? Number(m[1]) : 10;
}

async function main() {
  // Regions
  for (const [i, r] of regions.entries()) {
    const data = {
      name: r.name,
      district: r.district,
      lat: r.lat,
      lon: r.lon,
      altitudeMin: r.altitudeM[0],
      altitudeMax: r.altitudeM[1],
      species: r.species,
      summary: r.summary,
      sortOrder: i,
    };
    await prisma.region.upsert({ where: { id: r.id }, create: { id: r.id, ...data }, update: data });
  }

  // Farms
  for (const [i, f] of farms.entries()) {
    const data = {
      name: f.name,
      type: toDb<FarmType>(f.type),
      region: { connect: { id: f.regionId } },
      lat: f.lat,
      lon: f.lon,
      acres: f.acres ?? null,
      altitudeMin: f.altitudeM?.[0] ?? null,
      altitudeMax: f.altitudeM?.[1] ?? null,
      producers: f.producers ?? null,
      grownBy: f.grownBy ?? null,
      species: f.species,
      shadeTrees: f.shadeTrees,
      practices: f.practices,
      summary: f.summary,
      story: f.story,
      isSample: f.isSample,
      sortOrder: i,
    } satisfies Omit<Prisma.FarmCreateInput, 'id'>;
    await prisma.farm.upsert({ where: { id: f.id }, create: { id: f.id, ...data }, update: data });
  }

  // Green lots
  for (const [i, l] of lots.entries()) {
    const data = {
      name: l.name,
      species: l.species,
      process: l.process,
      varieties: l.varieties,
      grade: l.grade,
      region: { connect: { id: l.regionId } },
      ...(l.farmId ? { farm: { connect: { id: l.farmId } } } : {}),
      producerType: toDb<FarmType>(l.producerType),
      altitudeMin: l.altitudeM[0],
      altitudeMax: l.altitudeM[1],
      harvestSeason: l.harvestSeason,
      harvestMonths: l.harvestMonths,
      cupScore: l.cupScore,
      cupping: l.cupping as unknown as Prisma.InputJsonValue,
      cupNotes: l.cupNotes,
      moisturePct: l.moisturePct,
      waterActivity: l.waterActivity,
      screen: l.screen,
      defects: l.defects,
      density: l.density,
      bagKg: l.bagKg,
      bagType: l.bagType,
      bagsTotal: l.bagsTotal,
      bagsAvailable: l.bagsAvailable,
      minBags: l.minBags,
      warehouse: l.warehouse,
      incoterms: l.incoterms,
      shipmentWindow: l.shipmentWindow,
      priceType: toDb<PriceType>(l.price.type),
      priceAmount: l.price.type === 'indicative' ? l.price.perKg.amount : null,
      priceCurrency: l.price.type === 'indicative' ? l.price.perKg.currency : null,
      priceBasis: l.price.type === 'indicative' ? l.price.basis : null,
      certifications: l.certifications,
      eudrPlotsMapped: l.eudr.plotsMapped,
      eudrPlotsTotal: l.eudr.plotsTotal,
      eudrCheck: l.eudr.deforestationCheck,
      summary: l.summary,
      status: toDb<LotStatus>(l.status),
      isSample: l.isSample,
      sortOrder: i,
    } satisfies Omit<Prisma.GreenLotCreateInput, 'code'>;
    await prisma.greenLot.upsert({
      where: { code: l.code },
      create: { code: l.code, ...data },
      // Staff edit lots in the admin: never overwrite them unless asked.
      update: OVERWRITE ? { ...data, ...(l.farmId ? {} : { farm: { disconnect: true } }) } : {},
    });
    // Bags already gone in the sample data are recorded as one allocation, so the admin's
    // "left of total" matches what the website shows (available = total − allocations).
    const sold = l.bagsTotal - l.bagsAvailable;
    if (sold > 0 && (await prisma.lotAllocation.count({ where: { lotCode: l.code } })) === 0) {
      await prisma.lotAllocation.create({
        data: { lotCode: l.code, bags: sold, buyerName: 'Earlier buyers (sample data)', note: 'Allocated before the admin existed', actor: ACTOR.id },
      });
    }
  }

  // Products, variants and opening stock (ledger)
  let stockRows = 0;
  for (const [i, p] of products.entries()) {
    const data = {
      slug: p.slug,
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      species: p.species,
      composition: (p.composition ?? undefined) as Prisma.InputJsonValue | undefined,
      process: p.process,
      roastLevel: toDb<RoastLevel>(p.roastLevel),
      region: { connect: { id: p.regionId } },
      ...(p.farmId ? { farm: { connect: { id: p.farmId } } } : {}),
      ...(p.lotCode ? { lot: { connect: { code: p.lotCode } } } : {}),
      varieties: p.varieties,
      altitudeMin: p.altitudeM?.[0] ?? null,
      altitudeMax: p.altitudeM?.[1] ?? null,
      tastingNotes: p.tastingNotes,
      profile: p.profile as unknown as Prisma.InputJsonValue,
      bestFor: p.bestFor.map((b) => toDb<BrewMethod>(b)),
      grinds: p.grinds.map((g) => toDb<Grind>(g)),
      subscriptionDiscountPct: p.subscriptionDiscountPct,
      label: p.label as unknown as Prisma.InputJsonValue,
      sampleTraceCode: p.sampleTraceCode ?? null,
      badges: p.badges,
      isSample: p.isSample,
      sortOrder: i,
    } satisfies Omit<Prisma.ProductCreateInput, 'id'>;
    await prisma.product.upsert({
      where: { id: p.id },
      create: { id: p.id, ...data },
      // Staff edit coffees and prices in the admin: never overwrite them unless asked.
      update: OVERWRITE ? { ...data, ...(p.farmId ? {} : { farm: { disconnect: true } }) } : {},
    });

    for (const v of p.variants) {
      const variant = await prisma.productVariant.upsert({
        where: { sku: v.sku },
        create: {
          sku: v.sku,
          product: { connect: { id: p.id } },
          weightGrams: v.weightGrams,
          priceAmount: v.price.amount,
          currency: v.price.currency,
        },
        update: OVERWRITE ? { weightGrams: v.weightGrams, priceAmount: v.price.amount, currency: v.price.currency } : {},
      });
      const hasOpening = await prisma.inventoryMovement.count({
        where: { variantId: variant.id, reason: 'RECEIVED', actor: ACTOR.id },
      });
      if (!hasOpening && v.stock > 0) {
        await prisma.inventoryMovement.create({
          data: { variantId: variant.id, delta: v.stock, reason: 'RECEIVED', actor: ACTOR.id, note: 'Opening stock (sample data)' },
        });
        stockRows++;
      }
    }
  }

  // Trace records + roast batches
  for (const t of traceRecords) {
    const product = products.find((p) => p.slug === t.productSlug)!;
    await prisma.roastBatch.upsert({
      where: { code: t.roastBatch },
      create: {
        code: t.roastBatch,
        lot: { connect: { code: t.lotCode } },
        roastedOn: isoToDbDate(t.roastedOn),
        roastLevel: toDb<RoastLevel>(product.roastLevel),
        greenKg: greenKgFrom(t.events.find((e) => e.stage === 'roasting')?.detail),
        notes: 'Sample batch',
      },
      update: {},
    });
    await prisma.traceEvent.deleteMany({ where: { traceCode: t.code } });
    const data = {
      product: { connect: { slug: t.productSlug } },
      lot: { connect: { code: t.lotCode } },
      farm: { connect: { id: t.farmId } },
      roastBatch: { connect: { code: t.roastBatch } },
      roastedOn: isoToDbDate(t.roastedOn),
      bestBefore: isoToDbDate(t.bestBefore),
      weightGrams: t.weightGrams,
      isSample: t.isSample,
    } satisfies Omit<Prisma.TraceRecordCreateInput, 'code'>;
    await prisma.traceRecord.upsert({ where: { code: t.code }, create: { code: t.code, ...data }, update: data });
    await prisma.traceEvent.createMany({
      data: t.events.map((e, i) => ({
        traceCode: t.code,
        date: isoToDbDate(e.date),
        stage: e.stage,
        title: e.title,
        place: e.place,
        detail: e.detail,
        sortOrder: i,
      })),
    });
  }

  // Sample data that is no longer in the fixtures (e.g. the Uganda-era sample farms).
  // Only sample trace records and farms that nothing points to any more are removed.
  const staleTraces = await prisma.traceRecord.findMany({
    where: { isSample: true, code: { notIn: traceRecords.map((t) => t.code) } },
    select: { code: true },
  });
  for (const { code } of staleTraces) {
    await prisma.traceEvent.deleteMany({ where: { traceCode: code } });
    await prisma.traceRecord.delete({ where: { code } });
  }
  const { count: removedFarms } = await prisma.farm.deleteMany({
    where: {
      id: { notIn: farms.map((f) => f.id) },
      products: { none: {} },
      lots: { none: {} },
      traceRecords: { none: {} },
    },
  });
  if (staleTraces.length || removedFarms) {
    console.log(`Removed ${staleTraces.length} old sample trace records and ${removedFarms} old farms.`);
  }

  await prisma.auditLog.create({
    data: {
      actorType: ACTOR.type,
      actorId: ACTOR.id,
      action: 'seed.completed',
      entity: 'Database',
      entityId: 'seed',
      data: { regions: regions.length, farms: farms.length, lots: lots.length, products: products.length, traceRecords: traceRecords.length },
    },
  });

  console.log(
    `Seeded ${regions.length} regions, ${farms.length} farms, ${lots.length} lots, ${products.length} products, ` +
      `${traceRecords.length} trace records; ${stockRows} opening-stock movements added.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
