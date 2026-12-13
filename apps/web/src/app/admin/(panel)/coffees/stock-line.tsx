import type { AdminVariant } from '@boldstone/shared';
import { cn } from '@/lib/format';

/** "38 bags left of 50 · 12 sold" with a slim bar. Red when it's low. */
export function StockLine({ variant: v, className }: { variant: AdminVariant; className?: string }) {
  const total = Math.max(v.stock.received + Math.max(0, v.stock.adjusted), v.stock.left, 0);
  const left = Math.max(0, v.stock.left);
  const pct = total > 0 ? Math.min(100, Math.round((left / total) * 100)) : 0;
  return (
    <div className={className}>
      <p className={cn('tabular text-[0.9375rem]', v.isLow && 'text-cherry')}>
        <strong className="font-semibold">{left === 0 ? 'Sold out' : `${left} bag${left === 1 ? '' : 's'} left`}</strong>
        {total > 0 && left > 0 && <span className={v.isLow ? '' : 'text-ink-3'}> of {total}</span>}
        {v.stock.sold > 0 && <span className="text-sm text-ink-3"> · {v.stock.sold} sold</span>}
        {v.isLow && left > 0 && <span className="ml-2 text-xs font-medium">Running low</span>}
      </p>
      <div className="mt-1.5 h-1.5 max-w-md overflow-hidden rounded-full bg-ink/8" aria-hidden>
        <div className={cn('h-full rounded-full', v.isLow ? 'bg-cherry' : 'bg-leaf')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
