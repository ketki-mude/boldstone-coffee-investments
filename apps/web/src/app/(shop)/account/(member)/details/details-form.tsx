'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { CustomerMe } from '@boldstone/shared';
import { ActionForm, FormMessage, SubmitButton } from '@/components/admin/action-form';
import { Field, INPUT, SELECT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { deleteMyAccount, updateMyDetails } from '../../actions';

export function DetailsForm({ me, states }: { me: CustomerMe; states: [string, string][] }) {
  return (
    <ActionForm action={updateMyDetails} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <input name="fullName" defaultValue={me.fullName} required autoComplete="name" className={INPUT} />
        </Field>
        <Field label="Mobile" hint="For delivery updates">
          <input name="phone" defaultValue={me.phone} type="tel" autoComplete="tel" placeholder="04xx xxx xxx" className={INPUT} />
        </Field>
      </div>
      <Field label="Email" hint="Your Google account’s email. Orders and receipts use it.">
        <input value={me.email} readOnly className={INPUT} />
      </Field>
      <fieldset className="space-y-3">
        <legend className="mb-1.5 text-sm font-medium text-ink-2">Saved delivery address</legend>
        <input name="line1" defaultValue={me.address?.line1} placeholder="Street address" aria-label="Street address" autoComplete="address-line1" className={INPUT} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <input name="suburb" defaultValue={me.address?.suburb} placeholder="Suburb" aria-label="Suburb" autoComplete="address-level2" className={`${INPUT} col-span-2 sm:col-span-1`} />
          <select name="state" defaultValue={me.address?.state ?? ''} aria-label="State" className={SELECT}>
            <option value="">State</option>
            {states.map(([id]) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
          <input name="postcode" defaultValue={me.address?.postcode} inputMode="numeric" maxLength={4} placeholder="Postcode" aria-label="Postcode" autoComplete="postal-code" className={INPUT} />
        </div>
        <input name="directions" defaultValue={me.address?.directions} placeholder="Delivery notes (optional)" aria-label="Delivery notes" className={INPUT} />
        <p className="text-xs text-ink-3">Used to fill in checkout. It doesn’t change orders you’ve already placed.</p>
      </fieldset>
      <SubmitButton>Save details</SubmitButton>
    </ActionForm>
  );
}

export function DeleteAccount() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  if (!asking) {
    return (
      <button type="button" className="mt-4 inline-flex h-9 items-center rounded-[3px] px-3.5 text-sm text-cherry hover:bg-cherry/5" onClick={() => setAsking(true)}>
        Delete my account
      </button>
    );
  }
  return (
    <div className="mt-4 rounded-[3px] bg-cherry/5 p-3 text-sm">
      <p>Are you sure? This can’t be undone.</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={pending}
          className={buttonClass('primary', 'sm', 'bg-cherry hover:bg-cherry-2')}
          onClick={() =>
            start(async () => {
              const r = await deleteMyAccount();
              setResult(r);
              if (r.ok) {
                router.replace('/');
                router.refresh();
              }
            })
          }
        >
          {pending ? 'Deleting…' : 'Yes, delete'}
        </button>
        <button type="button" className={buttonClass('ghost', 'sm')} onClick={() => setAsking(false)}>
          Keep my account
        </button>
      </div>
      {result && !result.ok && <FormMessage ok={false}>{result.message}</FormMessage>}
    </div>
  );
}
