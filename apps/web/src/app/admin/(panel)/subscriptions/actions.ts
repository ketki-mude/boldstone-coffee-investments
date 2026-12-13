'use server';

import { refresh } from 'next/cache';
import type { ActionResult } from '@/lib/action-result';
import { staffSend } from '@/lib/server-api';

const DONE: Record<string, string> = {
  skip: 'Next delivery skipped.',
  pause: 'Subscription paused.',
  resume: 'Subscription resumed.',
  cancel: 'Subscription cancelled.',
  'change-date': 'Next charge date changed.',
  'change-item': 'Subscription updated.',
  'change-address': 'Delivery address changed.',
};

const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

/** One action for every subscription change; the form says which with a hidden "action" field. */
export async function changeSubscription(id: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const action = text(form, 'action');
  let body: Record<string, unknown>;
  switch (action) {
    case 'skip':
    case 'pause':
    case 'cancel':
      body = { action };
      break;
    case 'resume': {
      const next = text(form, 'nextChargeOn');
      body = { action, ...(next ? { nextChargeOn: next } : {}) };
      break;
    }
    case 'change-date': {
      const next = text(form, 'nextChargeOn');
      if (!next) return { ok: false, message: 'Pick a date.' };
      body = { action, nextChargeOn: next };
      break;
    }
    case 'change-item': {
      const quantity = Number(text(form, 'quantity'));
      body = {
        action,
        ...(text(form, 'grind') ? { grind: text(form, 'grind') } : {}),
        ...(Number.isInteger(quantity) && quantity > 0 ? { quantity } : {}),
        ...(text(form, 'frequency') ? { frequency: text(form, 'frequency') } : {}),
      };
      break;
    }
    case 'change-address':
      body = {
        action,
        address: {
          line1: text(form, 'line1'),
          suburb: text(form, 'suburb'),
          state: text(form, 'state'),
          postcode: text(form, 'postcode'),
          directions: text(form, 'directions'),
        },
      };
      break;
    default:
      return { ok: false, message: 'Unknown change.' };
  }
  const res = await staffSend('POST', `/admin/subscriptions/${encodeURIComponent(id)}`, body);
  if (!res.ok) return { ok: false, message: res.message };
  refresh();
  return { ok: true, message: `${DONE[action]} The customer has been emailed.` };
}
