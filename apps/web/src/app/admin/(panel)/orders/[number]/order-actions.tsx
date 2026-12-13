'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { type AdminOrder, CARRIERS, STATE_LABEL, type AustralianState, formatMoney } from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { ConfirmButton } from '@/components/admin/confirm-button';
import { MoreActions } from '@/components/admin/more-actions';
import { useStaff } from '@/components/admin/staff-context';
import { Field, INPUT, NextStep, ReadOnlyNote, SELECT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { fmtDate } from '@/lib/admin-format';
import { cancelOrder, changeAddress, moveOrders, refundOrder, resendEmail, sendReplacement, shipOrder } from '../actions';

const CARRIER_KEY = 'boldstone.admin.carrier';
const TO_SEND = new Set<AdminOrder['status']>(['paid', 'roasting', 'packed']);
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The one thing to do with this order now, at the top of the page. */
export function OrderNextStep({ order }: { order: AdminOrder }) {
  const { can } = useStaff();
  const [carrier, setCarrier] = useState<string>(CARRIERS[0].name);
  useEffect(() => {
    const saved = window.localStorage.getItem(CARRIER_KEY);
    if (saved && CARRIERS.some((c) => c.name === saved)) setCarrier(saved);
  }, []);
  const bags = order.lines.reduce((n, l) => n + l.quantity, 0);
  const where = order.address ? `${order.address.suburb} ${order.address.state}` : 'the customer';

  if (TO_SEND.has(order.status)) {
    return (
      <NextStep title="To send">
        <p className="text-[0.9375rem] text-ink-2">
          Pack {plural(bags, 'bag')} and post {bags === 1 ? 'it' : 'them'} to {where}. Then add the tracking number: the customer gets an email
          with the link.
        </p>
        <div className="mt-3">
          <Link href={`/admin/orders/slips?numbers=${order.number}`} target="_blank" className={buttonClass('secondary', 'sm')}>
            Print packing slip
          </Link>
        </div>
        {can('orders') ? (
          <ActionForm
            action={shipOrder.bind(null, order.number)}
            onResult={(r) => r.ok && window.localStorage.setItem(CARRIER_KEY, carrier)}
            className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[12rem_minmax(0,16rem)_auto] sm:items-end"
          >
            <Field label="Posted with">
              <select name="carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} className={SELECT}>
                {CARRIERS.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tracking number">
              <input name="trackingNumber" autoComplete="off" spellCheck={false} className={`${INPUT} font-mono`} />
            </Field>
            <SubmitButton pendingLabel="Sending…">Mark as sent</SubmitButton>
          </ActionForm>
        ) : (
          <div className="mt-4">
            <ReadOnlyNote />
          </div>
        )}
      </NextStep>
    );
  }

  if (order.status === 'out-for-delivery') {
    return (
      <NextStep title="Sent">
        <p className="text-[0.9375rem] text-ink-2">
          Sent {fmtDate(order.shippedAt)} with {order.carrier ?? 'the carrier'}.{' '}
          {order.trackingNumber ? (
            order.trackingUrl ? (
              <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="underline">
                Track parcel {order.trackingNumber}
              </a>
            ) : (
              <>Tracking {order.trackingNumber}.</>
            )
          ) : (
            'No tracking number.'
          )}
        </p>
        {can('orders') && (
          <ActionForm action={moveOrders.bind(null, [order.number], 'delivered')} className="mt-3">
            <p className="mb-2 text-sm text-ink-3">Nothing else to do. If you hear it has arrived, you can mark it delivered.</p>
            <SubmitButton variant="secondary" size="sm" pendingLabel="Saving…">
              Mark delivered
            </SubmitButton>
          </ActionForm>
        )}
      </NextStep>
    );
  }

  const text =
    order.status === 'delivered'
      ? `Delivered ${fmtDate(order.deliveredAt)}. Nothing to do.`
      : order.status === 'awaiting-payment'
        ? 'Not paid yet. If the customer doesn’t pay within an hour, it’s cancelled automatically and the bags go back on sale.'
        : `Cancelled${order.cancelReason ? `: ${order.cancelReason}` : ''}.`;
  return (
    <NextStep title={order.status === 'delivered' ? 'Delivered' : order.status === 'cancelled' ? 'Cancelled' : 'Not paid yet'}>
      <p className="text-[0.9375rem] text-ink-2">{text}</p>
    </NextStep>
  );
}

/** Rare jobs, folded away. Only what this order's status allows. */
export function OrderMoreActions({ order }: { order: AdminOrder }) {
  const { can } = useStaff();
  if (!can('orders')) return null;
  const status = order.status;
  const sentOrDone = status === 'out-for-delivery' || status === 'delivered';

  return (
    <MoreActions
      intro="For when something goes wrong: a damaged bag, a lost parcel, a change of address."
      actions={[
        {
          id: 'refund',
          label: 'Refund part',
          show: order.refundable.amount > 0 && status !== 'awaiting-payment',
          render: (done) => (
            <ActionForm action={refundOrder.bind(null, order.number)} onResult={done} className="space-y-3">
              <p className="text-sm text-ink-2">
                For a damaged bag or a price mistake. The order stays as it is. Up to {formatMoney(order.refundable)} can be refunded.
              </p>
              <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                <Field label="Amount ($)">
                  <input name="amount" inputMode="decimal" required placeholder="0.00" className={INPUT} />
                </Field>
                <Field label="Reason" hint="The customer sees this in their refund email.">
                  <input name="reason" required maxLength={300} className={INPUT} />
                </Field>
              </div>
              <ConfirmButton question="Send this refund to their card?" confirmLabel="Yes, refund">
                Refund
              </ConfirmButton>
            </ActionForm>
          ),
        },
        {
          id: 'cancel',
          label: status === 'awaiting-payment' ? 'Cancel' : 'Cancel & refund',
          danger: true,
          show: TO_SEND.has(status) || status === 'awaiting-payment',
          render: (done) => (
            <ActionForm action={cancelOrder.bind(null, order.number)} onResult={done} className="space-y-3">
              <p className="text-sm text-ink-2">
                {status === 'awaiting-payment'
                  ? 'Nothing was paid. The bags go back on sale.'
                  : order.refundable.amount > 0
                    ? `All ${formatMoney(order.refundable)} goes back to their card, the bags go back into stock and the customer is emailed.`
                    : 'Nothing was paid for this order, so there’s nothing to refund. The bags go back into stock.'}
                {order.lines.some((l) => l.purchase === 'subscription') && ' The subscription this order started is cancelled too.'}
              </p>
              <Field label="Reason">
                <input name="reason" required maxLength={300} className={INPUT} />
              </Field>
              <ConfirmButton danger question="Cancel this order?" confirmLabel="Yes, cancel it">
                Cancel order
              </ConfirmButton>
            </ActionForm>
          ),
        },
        {
          id: 'replacement',
          label: 'Send a free replacement',
          show: status !== 'awaiting-payment' && status !== 'cancelled',
          render: (done) => (
            <ActionForm action={sendReplacement.bind(null, order.number)} onResult={done} className="space-y-3">
              <p className="text-sm text-ink-2">
                For a lost parcel or a damaged bag: a new, free order with the same bags to the same address. It goes under To send.
              </p>
              <Field label="What happened">
                <input name="reason" required maxLength={300} placeholder="Parcel lost, bag split…" className={INPUT} />
              </Field>
              <ConfirmButton question="Create a free replacement?" confirmLabel="Yes, create it">
                Create replacement
              </ConfirmButton>
            </ActionForm>
          ),
        },
        {
          id: 'address',
          label: 'Change address',
          show: !sentOrDone && status !== 'cancelled',
          render: (done) => (
            <ActionForm action={changeAddress.bind(null, order.number)} onResult={done} className="space-y-3">
              <Field label="Street address">
                <input name="line1" required defaultValue={order.address?.line1} autoComplete="off" className={INPUT} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-[1fr_10rem_7rem]">
                <Field label="Suburb">
                  <input name="suburb" required defaultValue={order.address?.suburb} className={INPUT} />
                </Field>
                <Field label="State">
                  <select name="state" required defaultValue={order.address?.state ?? 'VIC'} className={SELECT}>
                    {(Object.keys(STATE_LABEL) as AustralianState[]).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Postcode">
                  <input name="postcode" required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} defaultValue={order.address?.postcode} className={INPUT} />
                </Field>
              </div>
              <Field label="Delivery notes">
                <input name="directions" maxLength={300} defaultValue={order.address?.directions} className={INPUT} />
              </Field>
              <SubmitButton>Save address</SubmitButton>
            </ActionForm>
          ),
        },
        {
          id: 'email',
          label: 'Email the customer again',
          show: Boolean(order.paidAt || order.shippedAt),
          render: (done) => (
            <ActionForm action={resendEmail.bind(null, order.number)} onResult={done} className="space-y-3">
              <Field label="Which email">
                <select name="template" className={SELECT} defaultValue={order.shippedAt ? 'order.shipped' : 'order.received'}>
                  {order.paidAt && <option value="order.received">“We’ve got your order”</option>}
                  {order.shippedAt && <option value="order.shipped">“It’s on its way” (with tracking)</option>}
                </select>
              </Field>
              <SubmitButton variant="secondary" pendingLabel="Sending…">
                Send to {order.customer.email}
              </SubmitButton>
            </ActionForm>
          ),
        },
      ]}
    />
  );
}
