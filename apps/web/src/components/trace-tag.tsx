import { farms, type TraceRecord } from '@boldstone/shared';
import { isoDate } from '@/lib/format';

/** What a bag's code tells you — stencilled on the jute sacks in the hero. Plain strings, safe to pass to client components. */
export interface TraceTagInfo {
  code: string;
  farm: string;
  rows: { label: string; value: string }[];
  href: string;
}

export function traceTagInfo(record: TraceRecord): TraceTagInfo {
  const farm = farms.find((f) => f.id === record.farmId);
  const harvest = record.events.find((e) => e.stage === 'harvest');
  const drying = record.events.find((e) => e.stage === 'drying');
  const rows: TraceTagInfo['rows'] = [];
  if (harvest) rows.push({ label: 'Picked', value: isoDate(harvest.date) });
  if (drying) rows.push({ label: 'Dried', value: drying.place.split('·')[0].trim() });
  rows.push({ label: 'Roasted', value: isoDate(record.roastedOn) });
  rows.push({ label: 'Lot', value: record.lotCode });
  return {
    code: record.code,
    farm: farm?.name.replace('Boldstone ', '') ?? '',
    rows,
    href: `/trace/${record.code}`,
  };
}
