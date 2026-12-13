import Link from 'next/link';
import type { ToRoastRow } from '@boldstone/shared';
import { Panel } from '@/components/admin/ui';
import { grindLabel, sizeLabel } from '@/lib/admin-format';

/** Bags the waiting (not yet sent) orders need, per coffee, size and grind. Handy when roasting to order. */
export function ToRoast({ rows, showRoastsLink = false }: { rows: ToRoastRow[]; showRoastsLink?: boolean }) {
  const bags = rows.reduce((n, r) => n + r.bags, 0);
  const grams = rows.reduce((n, r) => n + r.bags * r.weightGrams, 0);
  return (
    <Panel
      title="Ordered, not sent yet"
      actions={
        showRoastsLink ? (
          <Link href="/admin/roasts" className="text-sm underline">
            Record a roast
          </Link>
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <p className="text-sm text-ink-3">No orders waiting to be sent.</p>
      ) : (
        <>
          <p className="-mt-1 mb-2 text-sm text-ink-3">What the waiting orders need. Handy if you roast to order.</p>
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={`${r.productId}-${r.weightGrams}-${r.grind}`} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-[0.9375rem]">
                <span>
                  {r.productName} <span className="text-ink-3">· {sizeLabel(r.weightGrams)} · {grindLabel(r.grind)}</span>
                </span>
                <span className="tabular whitespace-nowrap">
                  <strong className="font-mono">{r.bags}</strong> bag{r.bags === 1 ? '' : 's'}
                  <span className="text-ink-3">
                    {' '}
                    · {r.orders} order{r.orders === 1 ? '' : 's'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-3">
            {bags} bag{bags === 1 ? '' : 's'} in all, {(grams / 1000).toLocaleString('en-AU', { maximumFractionDigits: 2 })} kg of roasted coffee.
          </p>
        </>
      )}
    </Panel>
  );
}
