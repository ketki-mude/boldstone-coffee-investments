'use server';

import { cookies } from 'next/headers';
import { refresh } from 'next/cache';
import type { CustomerMe, DeliveryAddress, Grind, SubscriptionAction, SubscriptionFrequency } from '@boldstone/shared';
import type { ActionResult } from '@/lib/action-result';
import { CUSTOMER_COOKIE, SIGNED_IN_FLAG, customerSend, signedInFlagCookie } from '@/lib/server-api';

function addressFrom(form: FormData): DeliveryAddress {
  return {
    line1: String(form.get('line1') ?? ''),
    suburb: String(form.get('suburb') ?? ''),
    state: String(form.get('state') ?? '') as DeliveryAddress['state'],
    postcode: String(form.get('postcode') ?? ''),
    ...(String(form.get('directions') ?? '').trim() ? { directions: String(form.get('directions')) } : {}),
  };
}

export async function cancelMyOrder(number: string): Promise<ActionResult> {
  const res = await customerSend('POST', `/account/orders/${encodeURIComponent(number)}/cancel`);
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Your order is cancelled. The refund is on its way to your card.' };
}

export async function changeMyOrderAddress(number: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const res = await customerSend('PUT', `/account/orders/${encodeURIComponent(number)}/address`, addressFrom(form));
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Address updated for this order.' };
}

export async function changeMySubscription(id: string, change: SubscriptionAction): Promise<ActionResult> {
  const res = await customerSend('POST', `/account/subscriptions/${encodeURIComponent(id)}`, change);
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: 'Saved.' };
}

export async function changeMySubscriptionForm(id: string, kind: 'change-date' | 'change-item' | 'change-address', _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const change: SubscriptionAction =
    kind === 'change-date'
      ? { action: 'change-date', nextChargeOn: String(form.get('nextChargeOn') ?? '') }
      : kind === 'change-address'
        ? { action: 'change-address', address: addressFrom(form) }
        : {
            action: 'change-item',
            ...(form.get('grind') ? { grind: String(form.get('grind')) as Grind } : {}),
            ...(form.get('quantity') ? { quantity: Number(form.get('quantity')) } : {}),
            ...(form.get('frequency') ? { frequency: String(form.get('frequency')) as SubscriptionFrequency } : {}),
          };
  return changeMySubscription(id, change);
}

/** Update card, step 1: Stripe's card form needs this secret. */
export async function startCardUpdate(): Promise<ActionResult<{ clientSecret: string }>> {
  const res = await customerSend<{ clientSecret: string }>('POST', '/account/card');
  if (!res.ok) return { ok: false, message: res.message };
  return { ok: true, data: res.data };
}

/** Update card, step 2: after Stripe saved it. Any missed renewal is charged straight away. */
export async function finishCardUpdate(setupIntentId: string): Promise<ActionResult<{ retried: string[] }>> {
  const res = await customerSend<{ retried: string[] }>('POST', '/account/card/confirm', { setupIntentId });
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  const retried = res.data.retried;
  return {
    ok: true,
    data: res.data,
    message: retried.length
      ? `Card saved. We’ve charged it for your missed delivery (${retried.join(', ')}), so your coffee is on its way.`
      : 'Card saved. Your next deliveries will use it.',
  };
}

export async function updateMyDetails(_prev: ActionResult | null, form: FormData): Promise<ActionResult<CustomerMe>> {
  const hasAddress = String(form.get('line1') ?? '').trim() !== '';
  const res = await customerSend<CustomerMe>('PUT', '/account/details', {
    fullName: String(form.get('fullName') ?? ''),
    phone: String(form.get('phone') ?? ''),
    ...(hasAddress ? { address: addressFrom(form) } : {}),
  });
  if (!res.ok) return { ok: false, message: res.message };
  // A new name shows in the header straight away.
  const jar = await cookies();
  if (jar.get(CUSTOMER_COOKIE)) jar.set(signedInFlagCookie(res.data.fullName));
  refresh();
  return { ok: true, message: 'Saved.', data: res.data };
}

export async function deleteMyAccount(): Promise<ActionResult> {
  const res = await customerSend('POST', '/account/delete');
  if (!res.ok) return { ok: false, message: res.message };
  const jar = await cookies();
  jar.delete(CUSTOMER_COOKIE);
  jar.delete(SIGNED_IN_FLAG);
  return { ok: true, message: 'Your account is deleted.' };
}
