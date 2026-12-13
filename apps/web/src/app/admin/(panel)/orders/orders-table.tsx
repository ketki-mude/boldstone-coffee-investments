'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { type AdminOrderListItem, type OrderTab, formatMoney } from '@boldstone/shared';
import { FormMessage } from '@/components/admin/action-form';
import { useStaff } from '@/components/admin/staff-context';
import { Badge, Cell, OrderStatusBadge, Row, Table } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { fmtDateTime } from '@/lib/admin-format';
import { moveOrders } from './actions';

/** What the bulk bar can do on each tab. */
const BULK: Partial<Record<OrderTab, { to: 'roasting' | 'packed' | 'delivered'; label: string }>> = {
  new: { to: 'roasting', label: 'Mark roasting' },
  roasting: { to: 'packed', label: 'Mark packed' },
  shipped: { to: 'delivered', label: 'Mark delivered' },
};

/** Tabs where printing packing slips makes sense. */
const SLIP_TABS: OrderTab[] = ['new', 'roasting', 'packed'];

export function OrdersTable({ items, tab }: { items: AdminOrderListItem[]; tab: OrderTab }) {
  const { can } = useStaff();
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const bulk = BULK[tab];
  const canSelect = can('orders') && (Boolean(bulk) || SLIP_TABS.includes(tab));
  const allSelected = items.length > 0 && selected.length === items.length;

  const toggle = (n: string) => setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));

  const runBulk = () => {
    if (!bulk || selected.length === 0) return;
    startTransition(async () => {
      const r = await moveOrders(selected, bulk.to, null);
      setResult(r);
      if (r.ok) setSelected([]);
    });
  };

  const head = [
    ...(canSelect
      ? [
          <input
            key="all"
            type="checkbox"
            aria-label="Select all orders on this page"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? [] : items.map((i) => i.number))}
            className="size-4 accent-ink"
          />,
        ]
      : []),
    'Order',
    'Customer',
    'Items',
    'Total',
    'Deliver to',
    'Status',
  ];

  return (
    <>
      {canSelect && (
        <div className="mb-3 flex min-h-11 flex-wrap items-center gap-2">
          <span className="text-sm text-ink-3">
            {selected.length === 0 ? 'Tick orders to act on several at once.' : `${selected.length} selected`}
          </span>
          {selected.length > 0 && (
            <>
              {bulk && (
                <button type="button" disabled={pending} onClick={runBulk} className={buttonClass('primary', 'sm')}>
                  {pending ? 'Working…' : bulk.label}
                </button>
              )}
              {SLIP_TABS.includes(tab) && (
                <Link
                  href={`/admin/orders/slips?numbers=${encodeURIComponent(selected.join(','))}`}
                  target="_blank"
                  className={buttonClass('secondary', 'sm')}
                >
                  Print packing slips
                </Link>
              )}
              <button type="button" onClick={() => setSelected([])} className={buttonClass('ghost', 'sm')}>
                Clear
              </button>
            </>
          )}
        </div>
      )}
      {result?.message && (
        <div className="mb-3">
          <FormMessage ok={result.ok}>
            {result.message}
            {result.ok && result.message.includes('No roast recorded') && (
              <>
                {' '}
                <Link href="/admin/roasts" className="underline">
                  Record a roast
                </Link>
              </>
            )}
          </FormMessage>
        </div>
      )}
      <Table head={head}>
        {items.map((o) => (
          <Row key={o.number} className={selected.includes(o.number) ? 'bg-leaf-3/50' : undefined}>
            {canSelect && (
              <Cell className="md:w-10">
                <input
                  type="checkbox"
                  aria-label={`Select ${o.number}`}
                  checked={selected.includes(o.number)}
                  onChange={() => toggle(o.number)}
                  className="size-4 accent-ink"
                />
              </Cell>
            )}
            <Cell label="Order">
              <Link href={`/admin/orders/${o.number}`} className="font-mono font-medium underline-offset-2 hover:underline">
                {o.number}
              </Link>
              <span className="block text-xs text-ink-3">{fmtDateTime(o.createdAt)}</span>
              <span className="mt-1 flex flex-wrap gap-1">
                {o.isReplacement && <Badge className="border-sun/60 bg-[#f6e7c8] text-[#7a5410]">Replacement</Badge>}
                {o.hasSubscription && <Badge>Subscription</Badge>}
              </span>
            </Cell>
            <Cell label="Customer">
              {o.customerName}
              <span className="block text-xs text-ink-3">{o.customerEmail}</span>
            </Cell>
            <Cell label="Items" className="md:max-w-[22rem]">
              {o.itemsSummary}
              <span className="block text-xs text-ink-3">
                {o.bags} bag{o.bags === 1 ? '' : 's'}
              </span>
            </Cell>
            <Cell label="Total" className="tabular whitespace-nowrap">
              {formatMoney(o.total)}
              {o.refunded.amount > 0 && <span className="block text-xs text-cherry">−{formatMoney(o.refunded)} refunded</span>}
            </Cell>
            <Cell label="Deliver to">{[o.suburb, o.state].filter(Boolean).join(', ') || '—'}</Cell>
            <Cell label="Status">
              <OrderStatusBadge status={o.status} refunded={o.refunded.amount > 0} />
            </Cell>
          </Row>
        ))}
      </Table>
    </>
  );
}
