import type { Metadata } from 'next';
import Link from 'next/link';
import { type AccountOrder, GRIND_LABEL, STATE_LABEL, formatMoney } from '@boldstone/shared';
import { fmtDate, fmtDateTime, sizeLabel } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { customerGet } from '@/lib/server-api';
import { AccountHeading, OrderStatusPill } from '../../account-ui';
import { OrderSelfService } from './self-service';

export const metadata: Metadata = { title: 'Your order', robots: { index: false } };

export default async function MyOrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const o = await customerGet<AccountOrder>(`/account/orders/${encodeURIComponent(number)}`, `/account/orders/${number}`);
  const cancelled = o.status === 'cancelled';

  return (
    <>
      <AccountHeading title={`Order ${o.number}`} back={{ href: '/account/orders', label: 'All orders' }}>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <OrderStatusPill status={o.status} refunded={o.refunded.amount > 0} />
          <span className="text-ink-3">Placed {fmtDate(o.createdAt)}</span>
        </div>
      </AccountHeading>
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-8 lg:col-span-7">

        {cancelled ? (
          <p className="rounded-[3px] border border-line-2 bg-paper-2 px-4 py-3 text-ink-2">
            This order was cancelled{o.refunded.amount > 0 ? ` and ${formatMoney(o.refunded)} was refunded to your card` : ''}.
          </p>
        ) : (
          <ol className="grid gap-3 sm:grid-cols-3" aria-label="Progress">
            {o.steps.map((s) => (
              <li key={s.status} className={cn('border-t-2 pt-2', s.done ? 'border-leaf' : 'border-line-2')}>
                <p className={cn('text-sm font-medium', s.done ? 'text-ink' : 'text-ink-3')}>{s.label}</p>
                {s.at && <p className="text-xs text-ink-3">{fmtDateTime(s.at)}</p>}
              </li>
            ))}
          </ol>
        )}

        {o.trackingNumber && (
          <div className="rounded-[3px] border border-line-2 px-4 py-3">
            <p className="text-sm text-ink-3">Sent with {o.carrier}</p>
            <p className="mt-1 font-mono">{o.trackingNumber}</p>
            {o.trackingUrl && (
              <a href={o.trackingUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block font-medium text-leaf underline">
                Track your parcel ↗
              </a>
            )}
          </div>
        )}

        <ul className="divide-y divide-line border-y border-line">
          {o.lines.map((l) => (
            <li key={l.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
              <span className="min-w-0 flex-1">
                {l.quantity} × {l.productName} <span className="text-ink-3">{sizeLabel(l.weightGrams)} · {GRIND_LABEL[l.grind]}</span>
                {l.traceCode && (
                  <Link href={`/trace/${l.traceCode}`} className="ml-2 font-mono text-xs text-leaf underline">
                    Trace {l.traceCode}
                  </Link>
                )}
              </span>
              <span className="tabular">{formatMoney(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="max-w-sm space-y-1.5 text-[0.9375rem]">
          <div className="flex justify-between text-ink-2">
            <dt>Subtotal</dt>
            <dd className="tabular">{formatMoney(o.subtotal)}</dd>
          </div>
          {o.discount.amount > 0 && (
            <div className="flex justify-between text-leaf">
              <dt>Subscription savings</dt>
              <dd className="tabular">−{formatMoney(o.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between text-ink-2">
            <dt>Delivery</dt>
            <dd className="tabular">{o.deliveryFee.amount === 0 ? 'Free' : formatMoney(o.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 font-medium">
            <dt>Total</dt>
            <dd className="tabular">{formatMoney(o.total)}</dd>
          </div>
          {o.refunded.amount > 0 && (
            <div className="flex justify-between text-ink-2">
              <dt>Refunded</dt>
              <dd className="tabular">−{formatMoney(o.refunded)}</dd>
            </div>
          )}
        </dl>
      </div>

      <aside className="space-y-6 lg:col-span-5">
        {o.address && (
          <div className="rounded-[3px] border border-line bg-paper-2/40 p-5">
            <p className="eyebrow text-ink-3">Delivering to</p>
            <p className="mt-2 leading-relaxed">
              {o.address.line1}
              <br />
              {o.address.suburb} {o.address.state} {o.address.postcode}
            </p>
            {o.address.directions && <p className="mt-2 text-sm text-ink-3">{o.address.directions}</p>}
          </div>
        )}
        <OrderSelfService
          number={o.number}
          canCancel={o.canCancel}
          canEditAddress={o.canEditAddress}
          address={o.address}
          states={Object.entries(STATE_LABEL)}
        />
        <p className="text-sm text-ink-3">
          Something wrong with your order?{' '}
          <Link href="/contact" className="underline">
            Contact us
          </Link>{' '}
          and quote {o.number}.
        </p>
      </aside>
    </div>
    </>
  );
}
