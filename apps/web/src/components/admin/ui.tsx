import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { ORDER_STATUS_LABEL, type OrderStatus } from '@boldstone/shared';
import { cn } from '@/lib/format';

/* Shared building blocks for the back office. Plain and dense: it's a work tool. */

export const INPUT =
  'h-11 w-full rounded-[3px] border border-line-2 bg-white px-3 text-[0.9375rem] text-ink placeholder:text-ink-3/70 focus:border-ink focus:outline-none disabled:bg-paper-2 disabled:text-ink-3';
export const TEXTAREA =
  'min-h-24 w-full rounded-[3px] border border-line-2 bg-white px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-3/70 focus:border-ink focus:outline-none';
export const SELECT = cn(INPUT, 'pr-8');

export function PageHeader({
  title,
  eyebrow,
  children,
  back,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  children?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-block text-sm text-ink-3 hover:text-ink">
            ← {back.label}
          </Link>
        )}
        {eyebrow && <p className="eyebrow mb-1.5 text-ink-3">{eyebrow}</p>}
        <h1 className="font-display text-[1.9rem] leading-tight sm:text-[2.2rem]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Panel({
  title,
  children,
  className,
  actions,
}: {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={cn('rounded-[4px] border border-line bg-white/70 p-4 sm:p-5', className)}>
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-[1.05rem] font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

const ORDER_BADGE: Record<OrderStatus, string> = {
  'awaiting-payment': 'border-line-2 bg-paper-2 text-ink-3',
  paid: 'border-cherry/40 bg-cherry/10 text-cherry',
  roasting: 'border-sun/60 bg-[#f6e7c8] text-[#7a5410]',
  packed: 'border-leaf/40 bg-leaf-3 text-leaf',
  'out-for-delivery': 'border-ink/30 bg-ink text-paper',
  delivered: 'border-line-2 bg-white text-ink-2',
  cancelled: 'border-line-2 bg-transparent text-ink-3 line-through decoration-ink-3/50',
};

export function OrderStatusBadge({ status, refunded }: { status: OrderStatus; refunded?: boolean }) {
  return (
    <Badge className={ORDER_BADGE[status]}>
      {status === 'cancelled' && refunded ? 'Refunded' : ORDER_STATUS_LABEL[status]}
    </Badge>
  );
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-[2px] font-mono text-[0.6875rem] font-medium uppercase tracking-[0.06em]',
        className ?? 'border-line-2 bg-paper-2 text-ink-2',
      )}
    >
      {children}
    </span>
  );
}

/** Link tabs (?tab=…), each with an optional count. */
export function Tabs({
  tabs,
  active,
  hrefFor,
}: {
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  hrefFor: (id: string) => string;
}) {
  return (
    <nav aria-label="Filter" className="-mx-1 mb-4 flex gap-1 overflow-x-auto pb-1 scrollbar-none">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={hrefFor(t.id)}
          aria-current={t.id === active ? 'page' : undefined}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-2 rounded-[3px] px-3 text-sm',
            t.id === active ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-ink/5',
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cn('tabular rounded-full px-1.5 font-mono text-[0.6875rem]', t.id === active ? 'bg-paper/20' : 'bg-ink/8')}>
              {t.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}

export function SearchForm({ placeholder, defaultValue, hidden }: { placeholder: string; defaultValue?: string; hidden?: Record<string, string> }) {
  return (
    <form role="search" className="mb-4 flex max-w-md gap-2">
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label className="sr-only" htmlFor="admin-search">
        Search
      </label>
      <input id="admin-search" name="q" defaultValue={defaultValue} placeholder={placeholder} className={INPUT} />
      <button className="h-11 shrink-0 rounded-[3px] border border-ink/70 px-4 text-sm hover:bg-ink hover:text-paper">Search</button>
    </form>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[4px] border border-dashed border-line-2 px-4 py-10 text-center text-ink-3">{children}</p>;
}

/** Label/value pairs. */
export function KV({ items, className }: { items: [ReactNode, ReactNode][]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-2 text-[0.9375rem]', className)}>
      {items
        .filter(([, v]) => v !== null && v !== undefined && v !== '')
        .map(([k, v], i) => (
          <div key={i} className="contents">
            <dt className="text-ink-3">{k}</dt>
            <dd className="min-w-0 break-words">{v}</dd>
          </div>
        ))}
    </dl>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-sm font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

export function Pagination({ page, pageSize, total, hrefFor }: { page: number; pageSize: number; total: number; hrefFor: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center gap-3 text-sm">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className="rounded-[3px] px-3 py-2 hover:bg-ink/5">
          ← Newer
        </Link>
      )}
      <span className="text-ink-3">
        Page {page} of {pages}
      </span>
      {page < pages && (
        <Link href={hrefFor(page + 1)} className="rounded-[3px] px-3 py-2 hover:bg-ink/5">
          Older →
        </Link>
      )}
    </nav>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <p
      className={cn(
        'rounded-[3px] border px-3 py-2.5 text-sm',
        tone === 'warn' ? 'border-sun/60 bg-[#f6e7c8] text-[#5c3f0c]' : 'border-line-2 bg-paper-2 text-ink-2',
      )}
    >
      {children}
    </p>
  );
}

/** A table on laptops; each row becomes a card on phones (cells carry their own labels). */
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[4px] border border-line bg-white/70">
      <table className="w-full border-collapse text-[0.9375rem]">
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-ink">
            {head.map((h, i) => (
              <th key={i} className="eyebrow px-3 py-2.5 text-left font-normal text-ink-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <tr className={cn('block px-3 py-3 hover:bg-paper-2/60 md:table-row md:p-0', className)}>{children}</tr>;
}

export function Cell({ label, children, className, ...rest }: ComponentProps<'td'> & { label?: string }) {
  return (
    <td className={cn('flex gap-2 py-0.5 align-top md:table-cell md:px-3 md:py-3', className)} {...rest}>
      {label && <span className="w-24 shrink-0 text-ink-3 md:hidden">{label}</span>}
      <span className="min-w-0">{children}</span>
    </td>
  );
}
