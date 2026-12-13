'use client';

import { useState } from 'react';
import { type AdminOrder, CARRIERS, STATE_LABEL, type AustralianState, formatMoney } from '@boldstone/shared';
import { ActionForm, FormMessage, SubmitButton } from '@/components/admin/action-form';
import { ConfirmButton } from '@/components/admin/confirm-button';
import { useStaff } from '@/components/admin/staff-context';
import { Field, INPUT, Panel, SELECT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { cn } from '@/lib/format';
import { cancelOrder, changeAddress, moveOrders, refundOrder, resendEmail, sendReplacement, shipOrder } from '../actions';

type Section = 'ship' | 'refund' | 'cancel' | 'replacement' | 'address' | 'email' | null;

const NEXT: Partial<Record<AdminOrder['status'], { to: 'roasting' | 'packed' | 'delivered'; label: string }>> = {
  paid: { to: 'roasting', label: 'Mark roasting' },
  roasting: { to: 'packed', label: 'Mark packed' },
  'out-for-delivery': { to: 'delivered', label: 'Mark delivered' },
};

const BACK: Partial<Record<AdminOrder['status'], { to: 'paid' | 'roasting'; label: string }>> = {
  roasting: { to: 'paid', label: 'Back to New' },
  packed: { to: 'roasting', label: 'Back to Roasting' },
};

/** Everything staff can do to this order, showing only what its status allows. */
export function OrderActions({ order }: { order: AdminOrder }) {
  const { can } = useStaff();
  const [open, setOpen] = useState<Section>(null);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  if (!can('orders')) return null;

  // A successful action closes its form and leaves its message at the top of the panel.
  const done = (r: ActionResult) => {
    if (!r.ok) return;
    setNotice(r);
    setOpen(null);
  };

  const status = order.status;
  const next = NEXT[status];
  const back = BACK[status];
  const canShip = status === 'paid' || status === 'roasting' || status === 'packed';
  const canCancel = status === 'awaiting-payment' || status === 'paid' || status === 'roasting' || status === 'packed';
  const canRefund = order.refundable.amount > 0;
  const canReplace = status !== 'awaiting-payment' && status !== 'cancelled';
  const canEditAddress = status !== 'out-for-delivery' && status !== 'delivered' && status !== 'cancelled';
  const canResend = Boolean(order.paidAt || order.shippedAt);

  const toggle = (s: Exclude<Section, null>) => {
    setNotice(null);
    setOpen((cur) => (cur === s ? null : s));
  };
  /** highlight: the obvious next step for this status (e.g. Ship once packed). */
  const tab = (s: Exclude<Section, null>, label: string, show: boolean, highlight = false) =>
    show && (
      <button
        type="button"
        aria-expanded={open === s}
        onClick={() => toggle(s)}
        className={cn(buttonClass(open === s || highlight ? 'primary' : 'secondary', 'sm'))}
      >
        {label}
      </button>
    );

  return (
    <Panel title="Actions">
      {notice?.message && (
        <div className="-mt-1 mb-4">
          <FormMessage ok={notice.ok}>{notice.message}</FormMessage>
        </div>
      )}
      {(next || back) && (
        <div className="mb-4 flex flex-wrap gap-2">
          {next && (
            <ActionForm action={moveOrders.bind(null, [order.number], next.to)} onResult={done}>
              <SubmitButton size="sm" pendingLabel="Working…">
                {next.label}
              </SubmitButton>
            </ActionForm>
          )}
          {back && (
            <ActionForm action={moveOrders.bind(null, [order.number], back.to)} onResult={done}>
              <SubmitButton size="sm" variant="ghost" pendingLabel="Working…">
                {back.label}
              </SubmitButton>
            </ActionForm>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {tab('ship', status === 'packed' ? 'Ship this order' : 'Ship', canShip, status === 'packed' && open !== 'ship')}
        {tab('refund', 'Part refund', canRefund)}
        {tab('cancel', 'Cancel order', canCancel)}
        {tab('replacement', 'Send replacement', canReplace)}
        {tab('address', 'Change address', canEditAddress)}
        {tab('email', 'Resend email', canResend)}
      </div>

      {status === 'cancelled' && !canRefund && (
        <p className="mt-3 text-sm text-ink-3">This order is cancelled. Nothing more to do.</p>
      )}

      {open === 'ship' && canShip && (
        <ActionForm action={shipOrder.bind(null, order.number)} onResult={done} className="mt-4 space-y-3 border-t border-line pt-4">
          <p className="text-sm text-ink-2">The customer gets an email with the tracking link. Bags without a trace code get one now.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Carrier">
              <select name="carrier" required defaultValue={CARRIERS[0].name} className={SELECT}>
                {CARRIERS.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tracking number" hint="Leave empty only if the carrier gave none.">
              <input name="trackingNumber" autoComplete="off" spellCheck={false} className={INPUT} />
            </Field>
          </div>
          <SubmitButton pendingLabel="Shipping…">Mark shipped</SubmitButton>
        </ActionForm>
      )}

      {open === 'refund' && canRefund && (
        <ActionForm action={refundOrder.bind(null, order.number)} onResult={done} className="mt-4 space-y-3 border-t border-line pt-4">
          <p className="text-sm text-ink-2">
            For a damaged bag or a price mistake. The order stays as it is. Up to {formatMoney(order.refundable)} can be refunded.
          </p>
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <Field label="Amount (AUD)">
              <input
                name="amount"
                inputMode="decimal"
                required
                placeholder="0.00"
                className={INPUT}
              />
            </Field>
            <Field label="Reason" hint="The customer sees this in their refund email.">
              <input name="reason" required maxLength={300} className={INPUT} />
            </Field>
          </div>
          <ConfirmButton question="Send this refund to the card?" confirmLabel="Yes, refund">
            Refund
          </ConfirmButton>
        </ActionForm>
      )}

      {open === 'cancel' && canCancel && (
        <ActionForm action={cancelOrder.bind(null, order.number)} onResult={done} className="mt-4 space-y-3 border-t border-line pt-4">
          <p className="text-sm text-ink-2">
            {status === 'awaiting-payment'
              ? 'The payment is called off and the bags are released.'
              : `Everything paid (${formatMoney(order.refundable)}) goes back to the card, the bags go back into stock and the customer is emailed.`}
            {order.lines.some((l) => l.purchase === 'subscription') && ' The subscription this order started is cancelled too.'}
          </p>
          <Field label="Reason">
            <input name="reason" required maxLength={300} className={INPUT} />
          </Field>
          <ConfirmButton danger question="Cancel this order?" confirmLabel="Yes, cancel">
            Cancel order
          </ConfirmButton>
        </ActionForm>
      )}

      {open === 'replacement' && canReplace && (
        <ActionForm action={sendReplacement.bind(null, order.number)} onResult={done} className="mt-4 space-y-3 border-t border-line pt-4">
          <p className="text-sm text-ink-2">
            Creates a free order with the same bags to the same address. It starts under New. Stock comes off now.
          </p>
          <Field label="What happened">
            <input name="reason" required maxLength={300} placeholder="Parcel lost, bag split…" className={INPUT} />
          </Field>
          <ConfirmButton question="Create a free replacement?" confirmLabel="Yes, create it">
            Send replacement
          </ConfirmButton>
        </ActionForm>
      )}

      {open === 'address' && canEditAddress && (
        <ActionForm action={changeAddress.bind(null, order.number)} onResult={done} className="mt-4 space-y-3 border-t border-line pt-4">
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
      )}

      {open === 'email' && canResend && (
        <ActionForm action={resendEmail.bind(null, order.number)} onResult={done} className="mt-4 space-y-3 border-t border-line pt-4">
          <Field label="Which email">
            <select name="template" className={SELECT} defaultValue={order.shippedAt ? 'order.shipped' : 'order.received'}>
              {order.paidAt && <option value="order.received">Order received</option>}
              {order.shippedAt && <option value="order.shipped">On its way (tracking)</option>}
            </select>
          </Field>
          <SubmitButton variant="secondary" pendingLabel="Sending…">
            Send to {order.customer.email}
          </SubmitButton>
        </ActionForm>
      )}
    </Panel>
  );
}
