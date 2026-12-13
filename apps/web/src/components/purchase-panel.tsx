'use client';

import Link from 'next/link';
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
import { cn, weight } from '@/lib/format';
import { IconMinus, IconPlus, IconTruck } from './icons';

const FREQUENCIES: SubscriptionFrequency[] = ['every-2-weeks', 'monthly', 'every-2-months'];

const SELECT =
  'h-12 w-full appearance-none rounded-[3px] border border-line-2 bg-white/70 pl-3.5 pr-10 text-[0.9375rem] text-ink transition-colors focus:border-ink focus:bg-white focus:outline-none';

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true">
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Three decisions, each with a sensible default (smallest bag in stock, roasted beans, one-off), then "Add to bag".
 * Subscribing is a single switch; its options only appear once it is on.
 */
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

  const [sku, setSku] = useState(firstInStock.sku);
  const [grind, setGrind] = useState<Grind>(initialGrind && product.grinds.includes(initialGrind) ? initialGrind : 'whole-bean');
  const [subscribe, setSubscribe] = useState(initialPurchase === 'subscription');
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
  const unit = subscribe ? subPrice : variant.price;
  const total = { ...unit, amount: unit.amount * qty };

  useEffect(() => {
    setChargeLabel(formatCalendarDate(nextChargeDate(new Date(), frequency)));
  }, [frequency]);

  useEffect(() => {
    const el = addRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0), { threshold: 0 });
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
      purchase: subscribe ? 'subscription' : 'one-time',
      frequency: subscribe ? frequency : undefined,
    });
  };

  return (
    <div>
      {/* Size */}
      <fieldset>
        <legend className="mb-2.5 text-sm font-medium">Size</legend>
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
                  'flex flex-col items-center rounded-[3px] border px-2 py-2.5 text-center transition-colors',
                  active ? 'border-ink bg-white/70 ring-1 ring-ink' : 'border-line-2 hover:border-ink/50',
                  out && 'text-ink-3',
                )}
              >
                <span className={cn('font-medium', out && 'line-through decoration-1')}>{weight(v.weightGrams)}</span>
                <span className="tabular text-[0.8125rem] text-ink-2">{formatMoney(v.price)}</span>
                {out ? (
                  <span className="mt-0.5 text-[0.6875rem] text-cherry">Sold out</span>
                ) : v.stock <= 8 ? (
                  <span className="mt-0.5 text-[0.6875rem] text-[#8a5a12]">Only {v.stock} left</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Beans or ground */}
      <fieldset className="mt-5">
        <legend className="mb-2.5 text-sm font-medium">Beans or ground</legend>
        <div className="grid grid-cols-2 gap-2">
          {product.grinds.map((g) => {
            const active = g === grind;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGrind(g)}
                aria-pressed={active}
                className={cn(
                  'h-12 rounded-[3px] border px-3 text-[0.9375rem] font-medium transition-colors',
                  active ? 'border-ink bg-white/70 ring-1 ring-ink' : 'border-line-2 hover:border-ink/50',
                )}
              >
                {GRIND_LABEL[g]}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[0.8125rem] text-ink-3">No grinder at home? Choose Ground Coffee.</p>
      </fieldset>

      {/* Subscribe */}
      <div className={cn('mt-5 rounded-[3px] border transition-colors', subscribe ? 'border-leaf bg-leaf-3/40' : 'border-line-2')}>
        <label className="flex cursor-pointer items-center gap-3.5 px-4 py-3.5">
          <input type="checkbox" checked={subscribe} onChange={(e) => setSubscribe(e.target.checked)} className="peer sr-only" />
          <span
            aria-hidden="true"
            className={cn(
              'relative h-6 w-10 shrink-0 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-leaf',
              subscribe ? 'bg-leaf' : 'bg-ink/20',
            )}
          >
            <span className={cn('absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform', subscribe && 'translate-x-4')} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Subscribe &amp; save {product.subscriptionDiscountPct}%</span>
            <span className="block text-[0.8125rem] text-ink-3">Skip or cancel any time</span>
          </span>
          <span className="tabular shrink-0 text-right text-sm">
            {formatMoney(subPrice)}
            <span className="block text-xs text-ink-3 line-through">{formatMoney(variant.price)}</span>
          </span>
        </label>
        {subscribe && (
          <div className="border-t border-leaf/25 px-4 pb-4 pt-3.5">
            <label className="flex items-center gap-3 text-sm">
              <span className="shrink-0">Deliver</span>
              <span className="relative block flex-1">
                <select value={frequency} onChange={(e) => setFrequency(e.target.value as SubscriptionFrequency)} className={cn(SELECT, 'h-10 text-sm')}>
                  {FREQUENCIES.map((f) => (
                    <option key={f} value={f}>
                      {FREQUENCY_LABEL[f]}
                    </option>
                  ))}
                </select>
                <Chevron />
              </span>
            </label>
            <p className="mt-2.5 text-[0.8125rem] text-ink-2">
              First bag ships now. Next charge <strong className="font-medium text-ink">{chargeLabel ?? '…'}</strong>.{' '}
              <Link href="/subscriptions" className="underline underline-offset-2 hover:text-ink">
                How it works
              </Link>
            </p>
          </div>
        )}
      </div>

      {/* Quantity + add */}
      <div className="mt-6 flex gap-3">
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
          <span>{soldOut ? 'Sold out in this size' : subscribe ? 'Subscribe' : 'Add to bag'}</span>
          {!soldOut && <span className="tabular">{formatMoney(total)}</span>}
        </button>
      </div>

      <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
        <IconTruck size={17} className="shrink-0 text-leaf" />
        Roasted every week in Melbourne · delivered across Australia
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
              {weight(variant.weightGrams)} · {GRIND_LABEL[grind]}
              {subscribe && ` · ${FREQUENCY_LABEL[frequency].toLowerCase()}`}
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
