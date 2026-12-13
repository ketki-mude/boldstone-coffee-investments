'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import {
  FREE_DELIVERY_THRESHOLD,
  FREQUENCY_LABEL,
  GRIND_LABEL,
  formatMoney,
} from '@boldstone/shared';
import { useCart } from '@/lib/cart';
import { cn, weight } from '@/lib/format';
import { IconArrowRight, IconClose, IconMinus, IconPlus, IconTruck } from './icons';
import { CardMarks } from './card-marks';
import { ProductBag } from './product-bag';
import { buttonClass } from './ui';

const WHOLESALE_FROM_KG = 5;

export function CartDrawer() {
  const { isOpen, close, lines, totals, setQuantity, remove, lastAdded } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const t = totals();
  const progress = Math.min(1, 1 - t.freeDeliveryRemaining.amount / FREE_DELIVERY_THRESHOLD.amount);
  // A bag this heavy is usually a café or an office — point them to wholesale prices instead.
  const kilos = t.lines.reduce((g, l) => g + l.variant.weightGrams * l.line.quantity, 0) / 1000;
  const looksWholesale = kilos >= WHOLESALE_FROM_KG;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, close]);

  return (
    <div className={cn('fixed inset-0 z-[60]', isOpen ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!isOpen}>
      <div
        className={cn('absolute inset-0 bg-ink/40 transition-opacity duration-300', isOpen ? 'opacity-100' : 'opacity-0')}
        onClick={close}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        className={cn(
          'absolute inset-y-0 right-0 flex w-full max-w-[28rem] flex-col bg-paper shadow-2xl outline-none transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <p className="font-display text-xl">
            Your bag <span className="font-mono text-sm text-ink-3">({lines.reduce((n, l) => n + l.quantity, 0)})</span>
          </p>
          <button type="button" onClick={close} className="inline-flex size-10 items-center justify-center rounded-[3px] hover:bg-ink/5" aria-label="Close bag">
            <IconClose size={20} />
          </button>
        </div>

        {lines.length > 0 && (
          <div className="border-b border-line px-5 py-3.5">
            <div className="flex items-center gap-2.5 text-sm text-ink-2">
              <IconTruck size={18} className="shrink-0 text-leaf" />
              {t.freeDeliveryRemaining.amount > 0 ? (
                <span>
                  <strong className="font-medium text-ink">{formatMoney(t.freeDeliveryRemaining)}</strong> away from free delivery
                </span>
              ) : (
                <span className="font-medium text-leaf">You’ve unlocked free delivery</span>
              )}
            </div>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full rounded-full bg-leaf transition-[width] duration-700" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-8 text-center">
              <p className="font-display text-2xl">Your bag is empty</p>
              <p className="mt-2 max-w-xs text-ink-2">Grown in Uganda, roasted in small batches in Melbourne and delivered across Australia.</p>
              <Link href="/shop" onClick={close} className={buttonClass('primary', 'md', 'mt-6')}>
                Browse coffee
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {t.lines.map(({ line, product, variant, lineTotal, discount }) => (
                <li
                  key={line.key}
                  className={cn('flex gap-4 px-5 py-5 transition-colors duration-1000', lastAdded === line.key && 'bg-leaf-3/40')}
                >
                  <Link href={`/shop/${product.slug}`} onClick={close} className="w-[4.5rem] shrink-0">
                    <ProductBag product={product} weightGrams={variant.weightGrams} shadow={false} idSuffix="-cart" className="w-full" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link href={`/shop/${product.slug}`} onClick={close} className="font-display text-lg leading-tight hover:underline">
                          {product.name}
                        </Link>
                        <p className="mt-1 text-sm text-ink-2">
                          {weight(variant.weightGrams)} · {GRIND_LABEL[line.grind].split(' (')[0]}
                        </p>
                        {line.purchase === 'subscription' && line.frequency && (
                          <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-leaf">
                            <span className="size-1.5 rounded-full bg-leaf" />
                            Subscription · {FREQUENCY_LABEL[line.frequency]}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="tabular text-[0.9375rem]">{formatMoney({ ...lineTotal, amount: lineTotal.amount - discount.amount })}</p>
                        {discount.amount > 0 && <p className="tabular text-xs text-ink-3 line-through">{formatMoney(lineTotal)}</p>}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-[3px] border border-line-2">
                        <button
                          type="button"
                          className="inline-flex size-8 items-center justify-center hover:bg-ink/5"
                          onClick={() => setQuantity(line.key, line.quantity - 1)}
                          aria-label={`Decrease ${product.name}`}
                        >
                          <IconMinus size={14} />
                        </button>
                        <span className="tabular w-7 text-center font-mono text-sm">{line.quantity}</span>
                        <button
                          type="button"
                          className="inline-flex size-8 items-center justify-center hover:bg-ink/5 disabled:opacity-30"
                          onClick={() => setQuantity(line.key, line.quantity + 1)}
                          disabled={line.quantity >= variant.stock}
                          aria-label={`Increase ${product.name}`}
                        >
                          <IconPlus size={14} />
                        </button>
                      </div>
                      <button type="button" onClick={() => remove(line.key)} className="text-sm text-ink-3 underline-offset-4 hover:text-ink hover:underline">
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {looksWholesale && (
          <Link
            href="/wholesale"
            onClick={close}
            className="group mx-5 mb-4 flex items-center gap-3 rounded-[3px] border border-leaf/40 bg-leaf-3/50 px-4 py-3 text-sm"
          >
            <span className="flex-1">
              <span className="block font-medium text-ink">Buying {kilos.toLocaleString('en-US')} kg for a café, hotel or office?</span>
              <span className="text-ink-2">Get wholesale prices from {WHOLESALE_FROM_KG} kg a month.</span>
            </span>
            <IconArrowRight size={17} className="shrink-0 text-leaf transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}

        {lines.length > 0 && (
          <div className="border-t border-line bg-paper-2/60 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-2">
                <dt>Subtotal</dt>
                <dd className="tabular">{formatMoney(t.subtotal)}</dd>
              </div>
              {t.discount.amount > 0 && (
                <div className="flex justify-between text-leaf">
                  <dt>Subscription savings</dt>
                  <dd className="tabular">−{formatMoney(t.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-ink-2">
                <dt>Delivery</dt>
                <dd>Calculated at checkout</dd>
              </div>
            </dl>
            <Link href="/checkout" onClick={close} className={buttonClass('primary', 'lg', 'mt-4 w-full')}>
              Checkout · {formatMoney({ ...t.subtotal, amount: t.subtotal.amount - t.discount.amount })}
            </Link>
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-ink-3">
              No account needed · <CardMarks label={false} /> Apple Pay · Google Pay
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
