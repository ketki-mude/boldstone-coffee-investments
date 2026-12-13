import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminOrder, STATE_LABEL, formatMoney, money } from '@boldstone/shared';
import { NotesPanel } from '@/components/admin/notes-panel';
import { Timeline } from '@/components/admin/timeline';
import { Badge, KV, OrderStatusBadge, PageHeader, Panel } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { fmtDateTime, grindLabel, sizeLabel } from '@/lib/admin-format';
import { telHref } from '@/lib/format';
import { staffGet } from '@/lib/server-api';
import { CopyButton } from './copy-button';
import { OrderActions } from './order-actions';

type Params = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { number } = await params;
  return { title: decodeURIComponent(number) };
}

const SOURCE_LABEL: Record<AdminOrder['source'], string> = {
  CHECKOUT: 'Shop',
  SUBSCRIPTION_RENEWAL: 'Subscription renewal',
  ADMIN: 'Replacement (free)',
  AGENT: 'Assistant',
};

export default async function OrderPage({ params }: Params) {
  const { number } = await params;
  const order = await staffGet<AdminOrder>(`/admin/orders/${encodeURIComponent(number)}`);
  const refunded = money(
    order.payments.reduce((n, p) => n + p.refunded.amount, 0),
    order.total.currency,
  );
  const a = order.address;
  const addressText = a
    ? [order.customer.fullName, a.line1, `${a.suburb} ${a.state} ${a.postcode}`, 'Australia'].join('\n')
    : '';

  return (
    <>
      <PageHeader
        back={{ href: '/admin/orders', label: 'Orders' }}
        eyebrow={`${SOURCE_LABEL[order.source]} · placed ${fmtDateTime(order.createdAt)}`}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            <span className="font-mono text-[1.7rem] sm:text-[2rem]">{order.number}</span>
            <OrderStatusBadge status={order.status} refunded={refunded.amount > 0} />
          </span>
        }
      >
        {order.status !== 'awaiting-payment' && order.status !== 'cancelled' && (
          <Link href={`/admin/orders/slips?numbers=${order.number}`} target="_blank" className={buttonClass('secondary', 'sm')}>
            Print packing slip
          </Link>
        )}
      </PageHeader>

      {(order.replacementFor || order.replacements.length > 0 || order.subscriptionId || order.cancelReason) && (
        <div className="mb-5 space-y-1 text-sm text-ink-2">
          {order.replacementFor && (
            <p>
              Free replacement for{' '}
              <Link href={`/admin/orders/${order.replacementFor}`} className="font-mono underline">
                {order.replacementFor}
              </Link>
              .
            </p>
          )}
          {order.replacements.length > 0 && (
            <p>
              Replaced by{' '}
              {order.replacements.map((r, i) => (
                <span key={r}>
                  {i > 0 && ', '}
                  <Link href={`/admin/orders/${r}`} className="font-mono underline">
                    {r}
                  </Link>
                </span>
              ))}
              .
            </p>
          )}
          {order.subscriptionId && (
            <p>
              Renewal of a{' '}
              <Link href={`/admin/subscriptions/${order.subscriptionId}`} className="underline">
                subscription
              </Link>
              .
            </p>
          )}
          {order.cancelReason && <p>Cancelled: {order.cancelReason}</p>}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-5">
          <Panel title="Bags">
            <ul className="divide-y divide-line">
              {order.lines.map((l) => (
                <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
                  <div className="min-w-0">
                    <p>
                      <strong className="font-mono">{l.quantity} ×</strong> {l.productName}{' '}
                      <span className="text-ink-3">
                        · {sizeLabel(l.weightGrams)} · {grindLabel(l.grind)}
                      </span>
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-3">
                      <span className="font-mono">{l.sku}</span>
                      {l.purchase === 'subscription' && <span>Subscription</span>}
                      {l.traceCode ? (
                        <a href={`/trace/${l.traceCode}`} target="_blank" rel="noreferrer" className="font-mono text-leaf underline">
                          Trace {l.traceCode}
                        </a>
                      ) : (
                        order.status !== 'awaiting-payment' && order.status !== 'cancelled' && <span>No trace code yet (given at packing)</span>
                      )}
                    </p>
                  </div>
                  <span className="tabular">{formatMoney(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <KV
              className="mt-4 border-t border-line pt-3"
              items={[
                ['Subtotal', formatMoney(order.subtotal)],
                ['Discount', order.discount.amount > 0 ? `−${formatMoney(order.discount)}` : ''],
                ['Delivery', order.deliveryFee.amount === 0 ? 'Free' : formatMoney(order.deliveryFee)],
                ['Total', <strong key="t">{formatMoney(order.total)}</strong>],
                ['Refunded', refunded.amount > 0 ? <span className="text-cherry">−{formatMoney(refunded)}</span> : ''],
                ['Can still refund', order.refundable.amount > 0 && refunded.amount > 0 ? formatMoney(order.refundable) : ''],
              ]}
            />
          </Panel>

          <OrderActions order={order} />

          <Timeline entries={order.timeline} />
        </div>

        <div className="min-w-0 space-y-5">
          <Panel
            title="Customer"
            actions={
              <Link href={`/admin/customers/${order.customer.id}`} className="text-sm underline">
                All their orders
              </Link>
            }
          >
            <p className="font-medium">
              {order.customer.fullName || 'No name'}{' '}
              {order.customer.signedIn && <Badge className="ml-1 border-leaf/40 bg-leaf-3 text-leaf">Account</Badge>}
            </p>
            <p className="mt-1 text-[0.9375rem]">
              <a href={`mailto:${order.customer.email}`} className="underline">
                {order.customer.email}
              </a>
            </p>
            {order.customer.phone && (
              <p className="text-[0.9375rem]">
                <a href={telHref(order.customer.phone)} className="underline">
                  {order.customer.phone}
                </a>
              </p>
            )}
          </Panel>

          <Panel title="Deliver to" actions={a ? <CopyButton text={addressText} label="Copy address" /> : undefined}>
            {a ? (
              <address className="not-italic leading-relaxed">
                {order.customer.fullName}
                <br />
                {a.line1}
                <br />
                {a.suburb} {a.state} {a.postcode}
                <span className="block text-xs text-ink-3">{STATE_LABEL[a.state]}</span>
                {a.directions && <span className="mt-2 block text-sm text-ink-2">Notes: {a.directions}</span>}
              </address>
            ) : (
              <p className="text-sm text-ink-3">No delivery address on this order.</p>
            )}
            {order.giftMessage && (
              <p className="mt-3 rounded-[3px] bg-paper-2 px-3 py-2 text-sm">
                <span className="text-ink-3">Gift message:</span> {order.giftMessage}
              </p>
            )}
            {order.business && (
              <KV
                className="mt-3 border-t border-line pt-3 text-sm"
                items={[
                  ['Business', order.business.name],
                  ['ABN', order.business.abn ?? ''],
                  ['Tax invoice', order.business.invoice ? 'Wanted' : ''],
                ]}
              />
            )}
          </Panel>

          {(order.carrier || order.shippedAt) && (
            <Panel title="Shipping">
              <KV
                items={[
                  ['Carrier', order.carrier ?? ''],
                  [
                    'Tracking',
                    order.trackingNumber ? (
                      order.trackingUrl ? (
                        <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="font-mono underline">
                          {order.trackingNumber}
                        </a>
                      ) : (
                        <span className="font-mono">{order.trackingNumber}</span>
                      )
                    ) : (
                      'None given'
                    ),
                  ],
                  ['Shipped', fmtDateTime(order.shippedAt)],
                  ['Delivered', fmtDateTime(order.deliveredAt)],
                ]}
              />
            </Panel>
          )}

          <Panel title="Payment">
            {order.payments.length === 0 ? (
              <p className="text-sm text-ink-3">{order.source === 'ADMIN' ? 'Free replacement: no payment.' : 'No payment started.'}</p>
            ) : (
              <ul className="space-y-3">
                {order.payments.map((p) => (
                  <li key={p.reference} className="text-[0.9375rem]">
                    <p className="flex flex-wrap items-center justify-between gap-2">
                      <span className="tabular">{formatMoney(p.amount)}</span>
                      <Badge
                        className={
                          p.status === 'SUCCEEDED'
                            ? 'border-leaf/40 bg-leaf-3 text-leaf'
                            : p.status === 'FAILED'
                              ? 'border-cherry/40 bg-cherry/10 text-cherry'
                              : undefined
                        }
                      >
                        {PAYMENT_STATUS[p.status]}
                      </Badge>
                    </p>
                    <p className="mt-0.5 break-all font-mono text-xs text-ink-3">
                      {p.provider} · {p.reference}
                    </p>
                    {p.refunded.amount > 0 && <p className="text-xs text-cherry">Refunded {formatMoney(p.refunded)}</p>}
                    {p.confirmedAt && <p className="text-xs text-ink-3">Paid {fmtDateTime(p.confirmedAt)}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <NotesPanel entity="Order" entityId={order.id} notes={order.notes} />
        </div>
      </div>
    </>
  );
}

const PAYMENT_STATUS: Record<AdminOrder['payments'][number]['status'], string> = {
  PENDING: 'Waiting',
  SUCCEEDED: 'Paid',
  FAILED: 'Failed',
  CANCELLED: 'Called off',
  REFUNDED: 'Refunded',
};
