'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FREQUENCY_LABEL,
  GRIND_LABEL,
  formatCalendarDate,
  formatMoney,
  nextChargeDate,
  percentOf,
  type Grind,
  type Product,
  type PurchaseType,
  type SubscriptionFrequency,
} from '@boldstone/shared';
import { useCart } from '@/lib/cart';
import { BREW_GUIDES } from '@/lib/brew';
import { cn, weight } from '@/lib/format';
import { IconCalendar, IconCheck, IconMinus, IconPlus, IconTruck } from './icons';

const FREQUENCIES: SubscriptionFrequency[] = ['every-2-weeks', 'monthly', 'every-2-months'];

export function PurchasePanel({
  product,
  initialGrind,
  initialPurchase = 'one-time',
}: {
  product: Product;
  initialGrind?: Grind;
  initialPurchase?: PurchaseType;
}) {
  const { add } = useCart();
  const firstInStock = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const recommendedGrind = BREW_GUIDES[product.bestFor[0]]?.grind;

  const [sku, setSku] = useState(firstInStock.sku);
  const [grind, setGrind] = useState<Grind>(
    initialGrind && product.grinds.includes(initialGrind) ? initialGrind : 'whole-bean',
  );
  const [purchase, setPurchase] = useState<PurchaseType>(initialPurchase);
  const [frequency, setFrequency] = useState<SubscriptionFrequency>('monthly');
  const [qty, setQty] = useState(1);
  const [chargeLabel, setChargeLabel] = useState<string | null>(null);
  const [showSticky, setShowSticky] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);

  const variant = product.variants.find((v) => v.sku === sku) ?? firstInStock;
  const soldOut = variant.stock <= 0;
  const subPrice = useMemo(
    () => ({ ...variant.price, amount: variant.price.amount - percentOf(variant.price, product.subscriptionDiscountPct).amount }),
    [variant, product.subscriptionDiscountPct],
  );
  const unit = purchase === 'subscription' ? subPrice : variant.price;
  const total = { ...unit, amount: unit.amount * qty };

  useEffect(() => {
    setChargeLabel(formatCalendarDate(nextChargeDate(new Date(), frequency)));
  }, [frequency]);

  useEffect(() => {
    const el = addRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (qty > variant.stock && variant.stock > 0) setQty(variant.stock);
  }, [variant, qty]);

  const onAdd = () => {
    if (soldOut) return;
    add({
      productSlug: product.slug,
      sku: variant.sku,
      grind,
      quantity: qty,
      purchase,
      frequency: purchase === 'subscription' ? frequency : undefined,
    });
  };

  return (
    <div>
      {/* Purchase type */}
      <fieldset>
        <legend className="eyebrow mb-3 text-ink-3">How would you like it?</legend>
        <div className="grid gap-2">
          {(['one-time', 'subscription'] as PurchaseType[]).map((type) => {
            const active = purchase === type;
            const price = type === 'subscription' ? subPrice : variant.price;
            return (
              <label
                key={type}
                className={cn(
                  'relative flex cursor-pointer flex-col rounded-[3px] border px-4 py-3.5 transition-colors',
                  active ? 'border-ink bg-white/60' : 'border-line-2 hover:border-ink/50',
                )}
              >
                <input type="radio" name="purchase" value={type} checked={active} onChange={() => setPurchase(type)} className="sr-only" />
                <span className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3">
                    <span className={cn('grid size-[1.1rem] place-items-center rounded-full border', active ? 'border-ink' : 'border-line-2')}>
                      {active && <span className="size-2 rounded-full bg-ink" />}
                    </span>
                    <span className="font-medium">
                      {type === 'one-time' ? 'One-time purchase' : 'Subscribe & save'}
                      {type === 'subscription' && (
                        <span className="ml-2 rounded-[2px] bg-leaf px-1.5 py-0.5 align-middle font-mono text-[0.625rem] uppercase tracking-[0.08em] text-paper">
                          −{product.subscriptionDiscountPct}%
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="tabular">
                    {type === 'subscription' && <span className="mr-2 text-sm text-ink-3 line-through">{formatMoney(variant.price)}</span>}
                    {formatMoney(price)}
                  </span>
                </span>
                {type === 'subscription' && active && (
                  <span className="mt-3 block border-t border-line pt-3">
                    <span className="flex flex-wrap gap-2">
                      {FREQUENCIES.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setFrequency(f);
                          }}
                          aria-pressed={frequency === f}
                          className={cn(
                            'h-8 rounded-full border px-3 text-sm transition-colors',
                            frequency === f ? 'border-ink bg-ink text-paper' : 'border-line-2 text-ink-2 hover:border-ink',
                          )}
                        >
                          {FREQUENCY_LABEL[f]}
                        </button>
                      ))}
                    </span>
                    <span className="mt-3 flex items-start gap-2 text-sm text-ink-2">
                      <IconCalendar size={16} className="mt-0.5 shrink-0 text-leaf" />
                      <span>
                        First bag ships now. {frequency === 'every-2-weeks' ? 'Next charge' : 'Next renewal'}{' '}
                        <strong className="font-medium text-ink">{chargeLabel ?? '…'}</strong>
                        {frequency !== 'every-2-weeks' && ', 2 days before month end'}. Skip, pause or cancel any time.
                      </span>
                    </span>
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Size */}
      <fieldset className="mt-7">
        <legend className="eyebrow mb-3 text-ink-3">Bag size</legend>
        <div className="grid grid-cols-3 gap-2">
          {product.variants.map((v) => {
            const active = v.sku === sku;
            const out = v.stock <= 0;
            return (
              <button
                key={v.sku}
                type="button"
                onClick={() => setSku(v.sku)}
                aria-pressed={active}
                className={cn(
                  'relative flex flex-col items-center rounded-[3px] border px-2 py-3 text-center transition-colors',
                  active ? 'border-ink bg-white/60' : 'border-line-2 hover:border-ink/50',
                  out && 'text-ink-3',
                )}
              >
                <span className={cn('font-display text-xl', out && 'line-through decoration-1')}>{weight(v.weightGrams)}</span>
                <span className="tabular mt-0.5 text-[0.8125rem] text-ink-2">{formatMoney(v.price)}</span>
                {out ? (
                  <span className="mt-1 font-mono text-[0.625rem] uppercase tracking-[0.08em] text-cherry">Sold out</span>
                ) : v.stock <= 8 ? (
                  <span className="mt-1 font-mono text-[0.625rem] uppercase tracking-[0.08em] text-[#8a5a12]">{v.stock} left</span>
                ) : (
                  <span className="mt-1 font-mono text-[0.625rem] uppercase tracking-[0.08em] text-ink-3">
                    {v.weightGrams === 250 ? '≈ 16 cups' : v.weightGrams === 500 ? '≈ 33 cups' : '≈ 66 cups'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Grind */}
      <fieldset className="mt-7">
        <legend className="eyebrow mb-3 flex w-full items-center justify-between text-ink-3">
          <span>Grind</span>
          <span className="normal-case tracking-normal">No grinder? Pick your brewer.</span>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {product.grinds.map((g) => {
            const active = g === grind;
            const [main, sub] = GRIND_LABEL[g].split(' (');
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGrind(g)}
                aria-pressed={active}
                className={cn(
                  'flex items-center justify-between rounded-[3px] border px-3.5 py-2.5 text-left transition-colors',
                  active ? 'border-ink bg-white/60' : 'border-line-2 hover:border-ink/50',
                )}
              >
                <span>
                  <span className="block text-[0.9375rem]">{main}</span>
                  {sub && <span className="block text-xs text-ink-3">{sub.replace(')', '')}</span>}
                </span>
                {g === recommendedGrind && (
                  <span className="ml-2 shrink-0 font-mono text-[0.5625rem] uppercase tracking-[0.1em] text-leaf">Best match</span>
                )}
                {active && g !== recommendedGrind && <IconCheck size={16} className="ml-2 shrink-0" />}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Quantity + add */}
      <div className="mt-8 flex gap-3">
        <div className="inline-flex h-[3.25rem] items-center rounded-[3px] border border-line-2">
          <button
            type="button"
            className="inline-flex h-full w-11 items-center justify-center hover:bg-ink/5 disabled:opacity-30"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
          >
            <IconMinus size={16} />
          </button>
          <span className="tabular w-8 text-center font-mono" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            className="inline-flex h-full w-11 items-center justify-center hover:bg-ink/5 disabled:opacity-30"
            onClick={() => setQty((q) => Math.min(Math.max(1, variant.stock), q + 1))}
            disabled={soldOut || qty >= variant.stock}
            aria-label="Increase quantity"
          >
            <IconPlus size={16} />
          </button>
        </div>
        <button
          ref={addRef}
          type="button"
          onClick={onAdd}
          disabled={soldOut}
          className="inline-flex h-[3.25rem] flex-1 items-center justify-between gap-3 rounded-[3px] bg-ink px-5 text-base font-medium text-paper transition-colors hover:bg-forest-2 disabled:cursor-not-allowed disabled:bg-ink/30"
        >
          <span>{soldOut ? 'Sold out in this size' : purchase === 'subscription' ? 'Start subscription' : 'Add to bag'}</span>
          {!soldOut && <span className="tabular">{formatMoney(total)}</span>}
        </button>
      </div>

      <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
        <IconTruck size={17} className="shrink-0 text-leaf" />
        Roasted weekly in Fort Portal · delivered across Uganda in 1–4 days
      </p>

      {/* Mobile sticky bar */}
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-300 lg:hidden',
          showSticky ? 'translate-y-0' : 'translate-y-full',
        )}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg leading-tight">{product.name}</p>
            <p className="truncate text-xs text-ink-3">
              {weight(variant.weightGrams)} · {GRIND_LABEL[grind].split(' (')[0]}
              {purchase === 'subscription' && ` · ${FREQUENCY_LABEL[frequency].toLowerCase()}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onAdd}
            disabled={soldOut}
            className="inline-flex h-11 items-center gap-2 rounded-[3px] bg-ink px-4 text-sm font-medium text-paper disabled:bg-ink/30"
          >
            {soldOut ? 'Sold out' : <>Add · {formatMoney(total)}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
