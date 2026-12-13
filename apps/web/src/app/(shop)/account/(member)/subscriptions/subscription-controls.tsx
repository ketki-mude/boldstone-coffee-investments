'use client';

import { useState, useTransition } from 'react';
import { FREQUENCY_LABEL, GRIND_LABEL, type SubscriptionAction, type SubscriptionView } from '@boldstone/shared';
import { ActionForm, FormMessage, SubmitButton } from '@/components/admin/action-form';
import { INPUT, SELECT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { changeMySubscription, changeMySubscriptionForm } from '../../actions';

type Panel = 'date' | 'item' | 'address' | 'cancel' | null;

export function SubscriptionControls({ sub, today, states }: { sub: SubscriptionView; today: string; states: [string, string][] }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const run = (change: SubscriptionAction) =>
    start(async () => {
      setResult(await changeMySubscription(sub.id, change));
      setPanel(null);
    });
  const toggle = (p: Panel) => {
    setResult(null);
    setPanel((cur) => (cur === p ? null : p));
  };
  const tomorrow = new Date(new Date(`${today}T12:00:00Z`).getTime() + 86_400_000).toISOString().slice(0, 10);
  const small = buttonClass('secondary', 'sm');

  return (
    <div className="mt-5 border-t border-line pt-4">
      <div className="flex flex-wrap gap-2">
        {sub.status === 'ACTIVE' && !sub.needsAttention && (
          <button type="button" disabled={pending} className={small} onClick={() => run({ action: 'skip' })}>
            Skip next delivery
          </button>
        )}
        {sub.status === 'ACTIVE' && (
          <button type="button" className={small} onClick={() => toggle('date')}>
            Change date
          </button>
        )}
        <button type="button" className={small} onClick={() => toggle('item')}>
          Change coffee options
        </button>
        <button type="button" className={small} onClick={() => toggle('address')}>
          Change address
        </button>
        {sub.status === 'ACTIVE' ? (
          <button type="button" disabled={pending} className={small} onClick={() => run({ action: 'pause' })}>
            Pause
          </button>
        ) : (
          <button type="button" disabled={pending} className={buttonClass('primary', 'sm')} onClick={() => run({ action: 'resume' })}>
            Resume
          </button>
        )}
        <button type="button" className="inline-flex h-9 items-center rounded-[3px] px-3.5 text-sm text-cherry hover:bg-cherry/5" onClick={() => toggle('cancel')}>
          Cancel subscription
        </button>
      </div>

      {panel === 'date' && (
        <ActionForm action={changeMySubscriptionForm.bind(null, sub.id, 'change-date')} className="mt-4 flex flex-wrap items-end gap-3" onResult={(r) => r.ok && setPanel(null)}>
          <label className="block">
            <span className="mb-1 block text-sm text-ink-2">Next charge on</span>
            <input type="date" name="nextChargeOn" min={tomorrow} defaultValue={sub.nextChargeOn} required className={INPUT} />
          </label>
          <SubmitButton size="sm">Save date</SubmitButton>
        </ActionForm>
      )}
      {panel === 'item' && (
        <ActionForm action={changeMySubscriptionForm.bind(null, sub.id, 'change-item')} className="mt-4 grid gap-3 sm:grid-cols-4 sm:items-end" onResult={(r) => r.ok && setPanel(null)}>
          <label className="block">
            <span className="mb-1 block text-sm text-ink-2">Beans or ground</span>
            <select name="grind" defaultValue={sub.grind} className={SELECT}>
              {(['whole-bean', 'ground'] as const).map((g) => (
                <option key={g} value={g}>
                  {GRIND_LABEL[g]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-ink-2">Bags</span>
            <input type="number" name="quantity" min={1} max={10} defaultValue={sub.quantity} className={INPUT} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-ink-2">How often</span>
            <select name="frequency" defaultValue={sub.frequency} className={SELECT}>
              {Object.entries(FREQUENCY_LABEL).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <SubmitButton size="sm">Save</SubmitButton>
        </ActionForm>
      )}
      {panel === 'address' && (
        <ActionForm action={changeMySubscriptionForm.bind(null, sub.id, 'change-address')} className="mt-4 grid gap-3 sm:grid-cols-2" onResult={(r) => r.ok && setPanel(null)}>
          <input name="line1" defaultValue={sub.address?.line1} required placeholder="Street address" aria-label="Street address" className={`${INPUT} sm:col-span-2`} />
          <input name="suburb" defaultValue={sub.address?.suburb} required placeholder="Suburb" aria-label="Suburb" className={INPUT} />
          <div className="grid grid-cols-2 gap-3">
            <select name="state" defaultValue={sub.address?.state ?? ''} required aria-label="State" className={SELECT}>
              <option value="" disabled>
                State
              </option>
              {states.map(([id]) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
            <input name="postcode" defaultValue={sub.address?.postcode} required inputMode="numeric" maxLength={4} placeholder="Postcode" aria-label="Postcode" className={INPUT} />
          </div>
          <input name="directions" defaultValue={sub.address?.directions} placeholder="Delivery notes (optional)" aria-label="Delivery notes" className={`${INPUT} sm:col-span-2`} />
          <div>
            <SubmitButton size="sm">Save address</SubmitButton>
          </div>
        </ActionForm>
      )}
      {panel === 'cancel' && (
        <div className="mt-4 rounded-[3px] bg-cherry/5 p-4 text-sm">
          <p>Cancel your {sub.productName} subscription? Nothing more will be charged. You can always start a new one from the shop.</p>
          <p className="mt-1 text-ink-3">Just need a break? Pause instead.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={pending} className={buttonClass('primary', 'sm', 'bg-cherry hover:bg-cherry-2')} onClick={() => run({ action: 'cancel' })}>
              {pending ? 'Cancelling…' : 'Yes, cancel'}
            </button>
            <button type="button" className={buttonClass('ghost', 'sm')} onClick={() => setPanel(null)}>
              Keep it
            </button>
          </div>
        </div>
      )}
      {result && <FormMessage ok={result.ok}>{result.message}</FormMessage>}
    </div>
  );
}
