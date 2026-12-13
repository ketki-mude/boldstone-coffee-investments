'use server';

import { refresh } from 'next/cache';
import type { PackResult } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { dollarsToCents, sizeLabel } from '@/lib/admin-format';
import { staffSend } from '@/lib/server-api';

type OrderMove = 'paid' | 'roasting' | 'packed' | 'delivered';

const MOVE_DONE: Record<OrderMove, string> = {
  paid: 'Moved back to To send.',
  roasting: 'Marked roasting.',
  packed: 'Marked packed.',
  delivered: 'Marked delivered.',
};

function packWarning(result: PackResult | undefined): string {
  const missing = result?.missingTrace ?? [];
  if (missing.length === 0) return '';
  const what = [...new Set(missing.map((m) => `${m.productName} ${sizeLabel(m.weightGrams)}`))];
  return ` (No roast recorded yet for ${what.join(', ')}, so those bags have no bag code. Record roasts under Coffees → Roasts & labels.)`;
}

/** Mark delivered (or, rarely, move an order back). */
export async function moveOrders(
  numbers: string[],
  to: OrderMove,
  _prev: ActionResult | null,
  _form?: FormData,
): Promise<ActionResult<PackResult>> {
  if (numbers.length === 0) return { ok: false, message: 'Tick at least one order.' };
  const res = await staffSend<PackResult>('POST', '/admin/orders/move', { numbers, to });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  const count = numbers.length > 1 ? ` (${numbers.length} orders)` : '';
  return { ok: true, message: `${MOVE_DONE[to]}${count}${packWarning(res.data)}`, data: res.data };
}

export async function shipOrder(number: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const carrier = String(form.get('carrier') ?? '').trim();
  const trackingNumber = String(form.get('trackingNumber') ?? '').trim();
  if (!carrier) return { ok: false, message: 'Pick the carrier.' };
  const res = await staffSend<PackResult>('POST', `/admin/orders/${encodeURIComponent(number)}/ship`, { carrier, trackingNumber });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return {
    ok: true,
    message: `${number} sent. The customer has been emailed${trackingNumber ? ' the tracking link' : ''}.${packWarning(res.data)}`,
  };
}

export async function refundOrder(number: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const amount = dollarsToCents(form.get('amount'));
  const reason = String(form.get('reason') ?? '').trim();
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, message: 'Enter an amount above $0.' };
  if (!reason) return { ok: false, message: 'Say why you’re refunding.' };
  const res = await staffSend('POST', `/admin/orders/${encodeURIComponent(number)}/refund`, { amount, reason });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Refund sent. The customer has been emailed.' };
}

export async function cancelOrder(number: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const reason = String(form.get('reason') ?? '').trim();
  if (!reason) return { ok: false, message: 'Say why it’s being cancelled.' };
  const res = await staffSend<{ refunded: number }>('POST', `/admin/orders/${encodeURIComponent(number)}/cancel`, { reason });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  const refunded = res.data?.refunded ?? 0;
  return {
    ok: true,
    message: refunded > 0 ? `Cancelled and $${(refunded / 100).toFixed(2)} refunded. The bags are back in stock.` : 'Cancelled. The bags are back on sale.',
  };
}

export async function sendReplacement(
  number: string,
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult<{ number: string }>> {
  const reason = String(form.get('reason') ?? '').trim();
  if (!reason) return { ok: false, message: 'Say what happened (lost, damaged…).' };
  const res = await staffSend<{ number: string }>('POST', `/admin/orders/${encodeURIComponent(number)}/replacement`, { reason });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: `Free replacement ${res.data.number} created. It’s under To send.`, data: res.data };
}

export async function changeAddress(number: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const address = {
    line1: String(form.get('line1') ?? ''),
    suburb: String(form.get('suburb') ?? ''),
    state: String(form.get('state') ?? ''),
    postcode: String(form.get('postcode') ?? ''),
    directions: String(form.get('directions') ?? ''),
  };
  const res = await staffSend('PUT', `/admin/orders/${encodeURIComponent(number)}/address`, address);
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Address updated.' };
}

export async function resendEmail(number: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const template = form.get('template') === 'order.shipped' ? 'order.shipped' : 'order.received';
  const res = await staffSend('POST', `/admin/orders/${encodeURIComponent(number)}/resend`, { template });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Email sent to the customer again.' };
}
