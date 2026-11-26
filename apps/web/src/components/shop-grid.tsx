'use client';

import { useMemo, useState } from 'react';
import { BREW_LABEL, ROAST_LABEL, type BrewMethod, type Product, type RoastLevel } from '@boldstone/shared';
import { cn } from '@/lib/format';
import { ProductCard } from './product-card';

const BREWS: BrewMethod[] = ['espresso', 'moka-pot', 'filter', 'french-press', 'milk-drinks'];
const ROASTS: RoastLevel[] = ['light', 'medium', 'medium-dark', 'dark'];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'h-9 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm transition-colors',
        active ? 'border-ink bg-ink text-paper' : 'border-line-2 text-ink-2 hover:border-ink hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

export function ShopGrid({ products, initialBrew }: { products: Product[]; initialBrew?: BrewMethod }) {
  const [brew, setBrew] = useState<BrewMethod | null>(initialBrew ?? null);
  const [roast, setRoast] = useState<RoastLevel | null>(null);

  const setBrewAndUrl = (b: BrewMethod | null) => {
    setBrew(b);
    try {
      const url = new URL(window.location.href);
      if (b) url.searchParams.set('brew', b);
      else url.searchParams.delete('brew');
      window.history.replaceState(null, '', url);
    } catch {
      /* ignore */
    }
  };

  const filtered = useMemo(
    () =>
      products.filter((p) => (!brew || p.bestFor.includes(brew)) && (!roast || p.roastLevel === roast)),
    [products, brew, roast],
  );

  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0 lg:top-[4.5rem]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="scrollbar-none flex items-center gap-2 overflow-x-auto">
            <span className="eyebrow mr-1 shrink-0 text-ink-3">Brew</span>
            <Chip active={!brew} onClick={() => setBrewAndUrl(null)}>
              Any way
            </Chip>
            {BREWS.map((b) => (
              <Chip key={b} active={brew === b} onClick={() => setBrewAndUrl(brew === b ? null : b)}>
                {BREW_LABEL[b]}
              </Chip>
            ))}
          </div>
          <div className="scrollbar-none flex items-center gap-2 overflow-x-auto">
            <span className="eyebrow mr-1 shrink-0 text-ink-3">Roast</span>
            {ROASTS.map((r) => (
              <Chip key={r} active={roast === r} onClick={() => setRoast(roast === r ? null : r)}>
                {ROAST_LABEL[r].replace(' roast', '')}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-6 font-mono text-xs uppercase tracking-[0.1em] text-ink-3" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? 'coffee' : 'coffees'}
        {brew && ` for ${BREW_LABEL[brew].toLowerCase()}`}
      </p>

      {filtered.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-12 xs:grid-cols-2 lg:grid-cols-4">
          {filtered.map((p, i) => (
            <ProductCard key={p.slug} product={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-[3px] border border-dashed border-line-2 px-6 py-16 text-center">
          <p className="font-display text-2xl">Nothing matches both filters</p>
          <button
            type="button"
            className="mt-4 text-sm font-medium underline underline-offset-4"
            onClick={() => {
              setBrewAndUrl(null);
              setRoast(null);
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
