import type { CuppingScores, FarmType, GreenLot, LotStatus, PriceIndication, Process, Species } from '@boldstone/shared';
import type { GreenLot as DbLot } from '../generated/prisma/client.js';
import { fromDb } from '../common/enum-map.js';

export function toSharedLot(l: DbLot): GreenLot {
  const price: PriceIndication =
    l.priceType === 'indicative' && l.priceAmount != null && l.priceCurrency
      ? { type: 'indicative', perKg: { amount: l.priceAmount, currency: l.priceCurrency }, basis: l.priceBasis ?? '' }
      : { type: 'on-request' };

  return {
    code: l.code,
    name: l.name,
    species: l.species as Species,
    process: l.process as Process,
    varieties: l.varieties,
    grade: l.grade,
    regionId: l.regionId,
    ...(l.farmId ? { farmId: l.farmId } : {}),
    producerType: fromDb<FarmType>(l.producerType),
    altitudeM: [l.altitudeMin, l.altitudeMax],
    harvestSeason: l.harvestSeason,
    harvestMonths: l.harvestMonths,
    cupScore: l.cupScore,
    cupping: l.cupping as unknown as CuppingScores,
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
    price,
    certifications: l.certifications,
    eudr: {
      plotsMapped: l.eudrPlotsMapped,
      plotsTotal: l.eudrPlotsTotal,
      deforestationCheck: l.eudrCheck,
    },
    summary: l.summary,
    status: fromDb<LotStatus>(l.status),
    isSample: l.isSample,
  };
}

/** Catalogue order: what you can buy first, then reserved/contracted, sold out last. */
export const LOT_STATUS_ORDER: LotStatus[] = ['available', 'pre-shipment', 'reserved', 'contracted', 'sold-out'];
