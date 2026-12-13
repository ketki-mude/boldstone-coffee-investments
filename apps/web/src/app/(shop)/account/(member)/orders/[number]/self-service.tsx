'use client';

import { useState, useTransition } from 'react';
import type { DeliveryAddress } from '@boldstone/shared';
import { ActionForm, FormMessage, SubmitButton } from '@/components/admin/action-form';
import { INPUT, SELECT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { cancelMyOrder, changeMyOrderAddress } from '../../../actions';

export function OrderSelfService({
  number,
  canCancel,
  canEditAddress,
  address,
  states,
}: {
  number: string;
  canCancel: boolean;
  canEditAddress: boolean;
  address?: DeliveryAddress;
  states: [string, string][];
}) {
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();

  if (!canCancel && !canEditAddress) return null;
  return (
    <div className="space-y-4 rounded-[3px] border border-line p-5">
      <p className="eyebrow text-ink-3">Change this order</p>
      {canEditAddress && !editing && (
        <button type="button" className={buttonClass('secondary', 'sm')} onClick={() => setEditing(true)}>
          Change delivery address
        </button>
      )}
      {canEditAddress && editing && (
        <ActionForm action={changeMyOrderAddress.bind(null, number)} className="space-y-3" onResult={(r) => r.ok && setEditing(false)}>
          <input name="line1" defaultValue={address?.line1} required placeholder="Street address" className={INPUT} aria-label="Street address" />
          <div className="grid grid-cols-2 gap-3">
            <input name="suburb" defaultValue={address?.suburb} required placeholder="Suburb" className={INPUT} aria-label="Suburb" />
            <input name="postcode" defaultValue={address?.postcode} required inputMode="numeric" maxLength={4} placeholder="Postcode" className={INPUT} aria-label="Postcode" />
          </div>
          <select name="state" defaultValue={address?.state ?? ''} required className={SELECT} aria-label="State">
            <option value="" disabled>
              State
            </option>
            {states.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <input name="directions" defaultValue={address?.directions} placeholder="Delivery notes (optional)" className={INPUT} aria-label="Delivery notes" />
          <div className="flex gap-2">
            <SubmitButton size="sm">Save address</SubmitButton>
            <button type="button" className={buttonClass('ghost', 'sm')} onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </ActionForm>
      )}
      {canCancel && (
        <div>
          {!asking ? (
            <button type="button" className="text-sm text-cherry underline" onClick={() => setAsking(true)}>
              Cancel this order
            </button>
          ) : (
            <div className="rounded-[3px] bg-cherry/5 p-3 text-sm">
              <p>Cancel {number}? You’ll get a full refund to your card. If this order started a subscription, that stops too.</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={pending}
                  className={buttonClass('primary', 'sm', 'bg-cherry hover:bg-cherry-2')}
                  onClick={() => start(async () => setResult(await cancelMyOrder(number)))}
                >
                  {pending ? 'Cancelling…' : 'Yes, cancel'}
                </button>
                <button type="button" className={buttonClass('ghost', 'sm')} onClick={() => setAsking(false)}>
                  Keep it
                </button>
              </div>
            </div>
          )}
          {result && <FormMessage ok={result.ok}>{result.message}</FormMessage>}
        </div>
      )}
    </div>
  );
}
