'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { type AdminOrderListItem, CARRIERS, formatMoney } from '@boldstone/shared';
import { FormMessage } from '@/components/admin/action-form';
import { useStaff } from '@/components/admin/staff-context';
import { Badge, Cell, OrderStatusBadge, Row, SELECT, INPUT, Table } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { fmtDate, fmtDateTime } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { shipOrder } from './actions';

const CARRIER_KEY = 'boldstone.admin.carrier';

function OrderBadges({ o }: { o: AdminOrderListItem }) {
  if (!o.isReplacement && !o.hasSubscription) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {o.isReplacement && <Badge className="border-sun/60 bg-[#f6e7c8] text-[#7a5410]">Free replacement</Badge>}
      {o.hasSubscription && <Badge>Subscription</Badge>}
    </span>
  );
}

/**
 * "To send": each order with its own send row (carrier + tracking + Mark as sent), so staff
 * can work down the list without opening every order. Enter in the tracking box sends it and
 * moves to the next one. Tick orders to print packing slips.
 */
export function ToSendList({ items }: { items: AdminOrderListItem[] }) {
  const { can } = useStaff();
  const canSend = can('orders');
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [carrier, setCarrier] = useState<string>(CARRIERS[0].name);
  const justSent = useRef(false);

  // Remember the carrier last used on this computer.
  useEffect(() => {
    const saved = window.localStorage.getItem(CARRIER_KEY);
    if (saved && CARRIERS.some((c) => c.name === saved)) setCarrier(saved);
  }, []);

  // After sending, put the cursor in the next order's tracking box.
  useEffect(() => {
    if (!justSent.current) return;
    justSent.current = false;
    document.querySelector<HTMLInputElement>('input[data-send-tracking]')?.focus();
    setSelected((s) => s.filter((n) => items.some((i) => i.number === n)));
  }, [items]);

  const send = async (number: string, trackingNumber: string): Promise<ActionResult> => {
    const form = new FormData();
    form.set('carrier', carrier);
    form.set('trackingNumber', trackingNumber);
    const r = await shipOrder(number, null, form);
    if (r.ok) {
      window.localStorage.setItem(CARRIER_KEY, carrier);
      justSent.current = true;
      setNotice(r);
    }
    return r;
  };

  const allSelected = items.length > 0 && selected.length === items.length;
  const toggle = (n: string) => setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));

  return (
    <>
      <div className="mb-3 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-sm text-ink-2">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? [] : items.map((i) => i.number))}
            className="size-4 accent-ink"
          />
          Select all
        </label>
        <Link
          href={selected.length ? `/admin/orders/slips?numbers=${encodeURIComponent(selected.join(','))}` : '#'}
          target={selected.length ? '_blank' : undefined}
          aria-disabled={selected.length === 0}
          onClick={(e) => selected.length === 0 && e.preventDefault()}
          className={cn(buttonClass('secondary', 'sm'), selected.length === 0 && 'pointer-events-none opacity-45')}
        >
          Print packing slips{selected.length ? ` (${selected.length})` : ''}
        </Link>
        {canSend && (
          <label className="ml-auto flex items-center gap-2 whitespace-nowrap text-sm text-ink-2">
            Posting with
            <select value={carrier} onChange={(e) => setCarrier(e.target.value)} className={cn(SELECT, 'h-9 w-auto')}>
              {CARRIERS.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {notice?.message && (
        <div className="mb-3">
          <FormMessage ok={notice.ok}>{notice.message}</FormMessage>
        </div>
      )}

      <ul className="space-y-3">
        {items.map((o) => (
          <li key={o.number} className={cn('rounded-[4px] border bg-white/70', selected.includes(o.number) ? 'border-leaf' : 'border-line')}>
            <div className="flex flex-wrap items-start gap-x-6 gap-y-2 px-4 pt-3.5 pb-3">
              <input
                type="checkbox"
                aria-label={`Select ${o.number} for packing slips`}
                checked={selected.includes(o.number)}
                onChange={() => toggle(o.number)}
                className="mt-1 size-4 accent-ink"
              />
              <div className="min-w-[9rem]">
                <Link href={`/admin/orders/${o.number}`} className="font-mono font-medium underline-offset-2 hover:underline">
                  {o.number}
                </Link>
                <span className="block text-xs text-ink-3">{fmtDateTime(o.createdAt)}</span>
              </div>
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-[0.9375rem]">{o.itemsSummary}</p>
                <p className="text-sm text-ink-3">
                  For {o.customerName}
                  {o.suburb ? ` · ${[o.suburb, o.state].filter(Boolean).join(' ')}` : ''}
                </p>
                <div className="mt-1">
                  <OrderBadges o={o} />
                </div>
              </div>
              <p className="tabular text-sm text-ink-2">{o.total.amount === 0 ? 'Free' : formatMoney(o.total)}</p>
            </div>
            {canSend && <SendRow number={o.number} onSend={send} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function SendRow({ number, onSend }: { number: string; onSend: (number: string, tracking: string) => Promise<ActionResult> }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-wrap items-center gap-2 border-t border-line bg-paper-2/50 px-4 py-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        const tracking = String(new FormData(e.currentTarget).get('trackingNumber') ?? '').trim();
        setError(null);
        start(async () => {
          const r = await onSend(number, tracking);
          if (!r.ok) setError(r.message ?? 'That didn’t work. Please try again.');
        });
      }}
    >
      <label className="sr-only" htmlFor={`track-${number}`}>
        Tracking number for {number}
      </label>
      <input
        id={`track-${number}`}
        name="trackingNumber"
        data-send-tracking
        autoComplete="off"
        spellCheck={false}
        placeholder="Tracking number"
        disabled={pending}
        className={cn(INPUT, 'h-9 max-w-xs flex-1 font-mono text-sm')}
      />
      <button type="submit" disabled={pending} className={buttonClass('primary', 'sm')}>
        {pending ? 'Sending…' : 'Mark as sent'}
      </button>
      <span className="text-xs text-ink-3">The customer gets an email with the tracking link.</span>
      {error && (
        <p role="alert" className="w-full text-sm text-cherry">
          {error}
        </p>
      )}
    </form>
  );
}

/** Sent and All: a plain table. */
export function OrdersTable({ items, showTracking }: { items: AdminOrderListItem[]; showTracking?: boolean }) {
  return (
    <Table head={['Order', 'Customer', 'Items', 'Total', showTracking ? 'Sent' : 'Status']}>
      {items.map((o) => (
        <Row key={o.number}>
          <Cell label="Order">
            <Link href={`/admin/orders/${o.number}`} className="font-mono font-medium underline-offset-2 hover:underline">
              {o.number}
            </Link>
            <span className="block text-xs text-ink-3">{fmtDate(o.createdAt)}</span>
            <OrderBadges o={o} />
          </Cell>
          <Cell label="Customer">
            {o.customerName}
            <span className="block text-xs text-ink-3">{[o.suburb, o.state].filter(Boolean).join(' ')}</span>
          </Cell>
          <Cell label="Items" className="md:max-w-[22rem]">
            {o.itemsSummary}
          </Cell>
          <Cell label="Total" className="tabular whitespace-nowrap">
            {o.total.amount === 0 ? 'Free' : formatMoney(o.total)}
            {o.refunded.amount > 0 && <span className="block text-xs text-cherry">−{formatMoney(o.refunded)} refunded</span>}
          </Cell>
          {showTracking ? (
            <Cell label="Sent">
              {o.shippedAt ? fmtDate(o.shippedAt) : '—'}
              <span className="block text-xs text-ink-3">
                {o.carrier}
                {o.trackingNumber &&
                  (o.trackingUrl ? (
                    <>
                      {' · '}
                      <a href={o.trackingUrl} target="_blank" rel="noreferrer" className="underline">
                        Track
                      </a>
                    </>
                  ) : (
                    ` · ${o.trackingNumber}`
                  ))}
              </span>
              {o.status === 'delivered' && <Badge className="mt-1 border-line-2 bg-white text-ink-2">Delivered</Badge>}
            </Cell>
          ) : (
            <Cell label="Status">
              <OrderStatusBadge status={o.status} refunded={o.refunded.amount > 0} />
            </Cell>
          )}
        </Row>
      ))}
    </Table>
  );
}
