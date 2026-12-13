import Link from 'next/link';
import { CUSTOMER_FLOW, ORDER_STATUS_CUSTOMER_LABEL, type OrderStatus, customerStep } from '@boldstone/shared';
import { cn } from '@/lib/format';

/** Page title inside the account area. */
export function AccountHeading({ title, children, back }: { title: string; children?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8 border-b border-line pb-5">
      {back && (
        <Link href={back.href} className="mb-3 inline-block text-sm text-ink-3 hover:text-ink">
          ← {back.label}
        </Link>
      )}
      <h1 className="text-[2rem] leading-tight sm:text-[2.4rem]">{title}</h1>
      {children && <div className="mt-1.5 text-ink-2">{children}</div>}
    </div>
  );
}

/** A box on the account pages. */
export function AccountCard({
  title,
  link,
  className,
  children,
}: {
  title: string;
  link?: { href: string; label: string };
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn('flex flex-col rounded-[4px] border border-line bg-white/40 p-5 sm:p-6', className)}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="eyebrow text-ink-3">{title}</h2>
        {link && (
          <Link href={link.href} className="text-sm font-medium text-ink underline-offset-4 hover:underline">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

const TONE: Record<OrderStatus, string> = {
  'awaiting-payment': 'bg-sun/25 text-ink',
  paid: 'bg-leaf-3 text-leaf',
  roasting: 'bg-leaf-3 text-leaf',
  packed: 'bg-leaf-3 text-leaf',
  'out-for-delivery': 'bg-leaf text-paper',
  delivered: 'bg-ink/[0.07] text-ink-2',
  cancelled: 'bg-cherry-2 text-cherry',
};

export function OrderStatusPill({ status, refunded = false }: { status: OrderStatus; refunded?: boolean }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium', TONE[status])}>
      {status === 'cancelled' && refunded ? 'Refunded' : ORDER_STATUS_CUSTOMER_LABEL[status]}
    </span>
  );
}

/** Three short bars: order received → on its way → delivered. */
export function OrderProgress({ status, className }: { status: OrderStatus; className?: string }) {
  const at = customerStep(status);
  if (at < 0) return null;
  return (
    <div className={cn('flex gap-1', className)} role="img" aria-label={`Step ${at + 1} of ${CUSTOMER_FLOW.length}: ${ORDER_STATUS_CUSTOMER_LABEL[status]}`}>
      {CUSTOMER_FLOW.map((s, i) => (
        <span key={s} className={cn('h-1.5 flex-1 rounded-full', i <= at ? 'bg-leaf' : 'bg-line')} />
      ))}
    </div>
  );
}
