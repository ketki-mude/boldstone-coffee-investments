import type { AdminVariant } from '@boldstone/shared';
import { cn } from '@/lib/format';

/** "38 left of 50" with a slim bar, then sold / held, and a low-stock warning. */
export function StockLine({ variant: v, className }: { variant: AdminVariant; className?: string }) {
  const total = Math.max(v.stock.received + Math.max(0, v.stock.adjusted), v.stock.left, 0);
  const left = Math.max(0, v.stock.left);
  const pct = total > 0 ? Math.min(100, Math.round((left / total) * 100)) : 0;
  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className={cn('tabular text-[0.9375rem]', v.isLow && 'text-cherry')}>
          <strong className="font-semibold">{left === 0 ? 'Sold out' : `${left} left`}</strong>
          {total > 0 && <span className={v.isLow ? '' : 'text-ink-3'}> of {total}</span>}
          {v.isLow && left > 0 && <span className="ml-2 text-xs font-medium uppercase tracking-[0.06em]">Low</span>}
        </p>
        <p className="tabular text-xs text-ink-3">
          {v.stock.sold} sold
          {v.stock.held > 0 && ` · ${v.stock.held} held in unpaid checkouts`}
          {v.stock.adjusted !== 0 && ` · ${v.stock.adjusted > 0 ? '+' : ''}${v.stock.adjusted} adjusted`}
        </p>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/8" aria-hidden>
        <div className={cn('h-full rounded-full', v.isLow ? 'bg-cherry' : 'bg-leaf')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
