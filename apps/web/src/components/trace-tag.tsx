import Link from 'next/link';
import { farms, type TraceRecord } from '@boldstone/shared';
import { cn, isoDate } from '@/lib/format';
import { IconArrowRight } from './icons';

/** A paper tag — like the specimen tags tied to sample bags at a dry mill. */
export function TraceTag({ record, className }: { record: TraceRecord; className?: string }) {
  const farm = farms.find((f) => f.id === record.farmId);
  const harvest = record.events.find((e) => e.stage === 'harvest');
  const drying = record.events.find((e) => e.stage === 'drying');
  return (
    <div
      className={cn(
        'relative w-[17.5rem] rounded-[3px] bg-paper px-5 pb-4 pt-6 text-ink shadow-[0_18px_40px_-12px_rgba(15,38,32,.45),0_2px_6px_rgba(15,38,32,.15)]',
        className,
      )}
    >
      <span className="absolute left-1/2 top-2.5 size-2.5 -translate-x-1/2 rounded-full border border-line-2 bg-paper-2" aria-hidden="true" />
      <div className="flex items-center justify-between border-b border-dashed border-line-2 pb-2.5">
        <p className="eyebrow text-ink-3">Bag no.</p>
        <p className="font-mono text-xs font-medium tracking-[0.06em]">{record.code}</p>
      </div>
      <p className="mt-3 font-display text-[1.35rem] leading-tight">{farm?.name.replace('Boldstone ', '')}</p>
      <dl className="mt-3 space-y-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.06em]">
        {harvest && (
          <div className="flex justify-between gap-4">
            <dt className="text-ink-3">Picked</dt>
            <dd>{isoDate(harvest.date)}</dd>
          </div>
        )}
        {drying && (
          <div className="flex justify-between gap-4">
            <dt className="text-ink-3">Dried</dt>
            <dd>{drying.place.split('·')[0].trim()}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-ink-3">Roasted</dt>
          <dd>{isoDate(record.roastedOn)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-3">Lot</dt>
          <dd>{record.lotCode}</dd>
        </div>
      </dl>
      <Link
        href={`/trace/${record.code}`}
        className="group mt-4 flex items-center justify-between border-t border-line pt-3 text-sm font-medium text-leaf"
      >
        See this bag’s journey
        <IconArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
