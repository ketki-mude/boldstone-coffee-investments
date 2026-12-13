import type { AdminLotListItem } from '@boldstone/shared';
import { cn } from '@/lib/format';

/** "120 left of 300 bags (60 kg)" with a bar showing what's left. */
export function BagsLine({ lot, large = false }: { lot: AdminLotListItem; large?: boolean }) {
  const pct = lot.bagsTotal > 0 ? Math.round((lot.bagsAvailable / lot.bagsTotal) * 100) : 0;
  const out = lot.bagsAvailable === 0;
  return (
    <div>
      <p className={cn('tabular', large ? 'text-[1.15rem]' : 'text-[0.9375rem]', out && 'text-cherry')}>
        <strong className="font-semibold">{out ? 'Sold out' : `${lot.bagsAvailable} left`}</strong>
        <span className={out ? '' : 'text-ink-3'}>
          {' '}
          of {lot.bagsTotal} bags ({lot.bagKg} kg)
        </span>
      </p>
      <div className={cn('mt-1.5 overflow-hidden rounded-full bg-ink/8', large ? 'h-2' : 'h-1.5')} aria-hidden>
        <div className={cn('h-full rounded-full', out ? 'bg-cherry' : 'bg-leaf')} style={{ width: `${pct}%` }} />
      </div>
      <p className="tabular mt-1 text-xs text-ink-3">
        {lot.bagsAllocated} sold · {(lot.bagsAvailable * lot.bagKg).toLocaleString('en-AU')} kg still available
      </p>
    </div>
  );
}
