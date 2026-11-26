import Link from 'next/link';
import { ROAST_LABEL, formatMoney, type Product } from '@boldstone/shared';
import { cn } from '@/lib/format';
import { ProductBag } from './product-bag';
import { SampleBadge } from './ui';

export function ProductCard({ product, className, priority }: { product: Product; className?: string; priority?: boolean }) {
  const from = product.variants.reduce((min, v) => (v.price.amount < min.amount ? v.price : min), product.variants[0].price);
  const inStock = product.variants.some((v) => v.stock > 0);

  return (
    <Link href={`/shop/${product.slug}`} className={cn('group block', className)} prefetch={priority}>
      <div className="relative flex aspect-[4/5] items-end justify-center overflow-hidden rounded-[3px] bg-paper-2">
        <div
          className="absolute inset-x-0 bottom-0 h-1/2 opacity-70"
          style={{ background: `radial-gradient(60% 70% at 50% 100%, ${product.label.base}22, transparent 70%)` }}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.badges.map((b) => (
            <span key={b} className="rounded-[2px] bg-paper/90 px-2 py-0.5 font-mono text-[0.625rem] uppercase tracking-[0.1em] text-ink">
              {b}
            </span>
          ))}
        </div>
        <SampleBadge show={product.isSample} className="absolute right-3 top-3 bg-paper/70" />
        <ProductBag
          product={product}
          className="relative w-[64%] translate-y-[5%] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-[1%] group-hover:rotate-[-1.5deg]"
          idSuffix="-card"
        />
      </div>
      <h3 className="mt-3 font-display text-[1.15rem] leading-tight sm:mt-4 sm:text-[1.375rem]">{product.name}</h3>
      <p className="mt-1 text-sm text-ink-2 sm:text-[0.9375rem]">{product.tastingNotes.join(', ')}</p>
      <p className="tabular mt-2 text-[0.9375rem]">
        <span className="text-ink-3">from </span>
        {formatMoney(from)}
      </p>
      <p className="mt-1 font-mono text-[0.625rem] uppercase tracking-[0.08em] text-ink-3">
        {!inStock ? <span className="text-cherry">Sold out</span> : ROAST_LABEL[product.roastLevel]}
      </p>
    </Link>
  );
}
