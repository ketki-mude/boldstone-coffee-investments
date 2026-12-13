'use client';

import {
  FREQUENCY_LABEL,
  GRIND_LABEL,
  STATE_LABEL,
  type AustralianState,
  type Grind,
  type SubscriptionFrequency,
  type SubscriptionView,
} from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { ConfirmButton } from '@/components/admin/confirm-button';
import { MoreActions } from '@/components/admin/more-actions';
import { Field, INPUT, SELECT } from '@/components/admin/ui';
import type { ActionResult } from '@/lib/action-result';
import { fmtDate } from '@/lib/admin-format';

type Action = (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;

/** Changes staff make when a customer emails or calls. One opens at a time. */
export function SubscriptionActions({ s, action, minDate }: { s: SubscriptionView; action: Action; minDate: string }) {
  const active = s.status === 'ACTIVE';
  const paused = s.status === 'PAUSED';
  const hidden = (name: string) => <input type="hidden" name="action" value={name} />;

  return (
    <MoreActions
      title="Change this subscription"
      intro="For when a customer emails or calls. They get an email about every change."
      actions={[
        {
          id: 'skip',
          label: 'Skip next delivery',
          show: active,
          render: (done) => (
            <ActionForm action={action} onResult={done} className="space-y-3">
              {hidden('skip')}
              <p className="text-sm text-ink-2">The delivery on {fmtDate(s.nextChargeOn)} won’t be charged or sent. The one after goes ahead as normal.</p>
              <SubmitButton size="sm" pendingLabel="Skipping…">
                Skip it
              </SubmitButton>
            </ActionForm>
          ),
        },
        {
          id: 'date',
          label: 'Change the date',
          show: active,
          render: (done) => (
            <ActionForm action={action} onResult={done} className="space-y-3">
              {hidden('change-date')}
              <Field label="Next delivery charged on">
                <input type="date" name="nextChargeOn" min={minDate} defaultValue={s.nextChargeOn} required className={INPUT} />
              </Field>
              <SubmitButton size="sm">Save date</SubmitButton>
            </ActionForm>
          ),
        },
        {
          id: 'item',
          label: 'Change coffee options',
          show: active || paused,
          render: (done) => (
            <ActionForm action={action} onResult={done} className="space-y-3">
              {hidden('change-item')}
              <p className="text-sm text-ink-2">From the next delivery on.</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Beans or ground">
                  <select name="grind" defaultValue={s.grind} className={SELECT}>
                    {(Object.keys(GRIND_LABEL) as Grind[]).map((g) => (
                      <option key={g} value={g}>
                        {GRIND_LABEL[g]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Bags each time">
                  <input type="number" name="quantity" min={1} max={10} defaultValue={s.quantity} className={INPUT} />
                </Field>
                <Field label="How often">
                  <select name="frequency" defaultValue={s.frequency} className={SELECT}>
                    {(Object.keys(FREQUENCY_LABEL) as SubscriptionFrequency[]).map((f) => (
                      <option key={f} value={f}>
                        {FREQUENCY_LABEL[f]}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <SubmitButton size="sm">Save changes</SubmitButton>
            </ActionForm>
          ),
        },
        {
          id: 'address',
          label: 'Change address',
          show: active || paused,
          render: (done) => (
            <ActionForm action={action} onResult={done} className="space-y-3">
              {hidden('change-address')}
              <Field label="Street address">
                <input name="line1" required defaultValue={s.address?.line1} autoComplete="off" className={INPUT} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-[1fr_7rem_6rem]">
                <Field label="Suburb">
                  <input name="suburb" required defaultValue={s.address?.suburb} className={INPUT} />
                </Field>
                <Field label="State">
                  <select name="state" required defaultValue={s.address?.state ?? 'VIC'} className={SELECT}>
                    {(Object.keys(STATE_LABEL) as AustralianState[]).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Postcode">
                  <input name="postcode" required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} defaultValue={s.address?.postcode} className={INPUT} />
                </Field>
              </div>
              <Field label="Delivery notes" hint="Optional, for the courier.">
                <input name="directions" defaultValue={s.address?.directions} className={INPUT} />
              </Field>
              <SubmitButton size="sm">Save address</SubmitButton>
            </ActionForm>
          ),
        },
        {
          id: 'pause',
          label: 'Pause',
          show: active,
          render: (done) => (
            <ActionForm action={action} onResult={done} className="space-y-3">
              {hidden('pause')}
              <p className="text-sm text-ink-2">Nothing is charged or sent until it’s resumed.</p>
              <SubmitButton size="sm" pendingLabel="Pausing…">
                Pause it
              </SubmitButton>
            </ActionForm>
          ),
        },
        {
          id: 'resume',
          label: 'Resume',
          show: paused,
          render: (done) => (
            <ActionForm action={action} onResult={done} className="space-y-3">
              {hidden('resume')}
              <Field label="Next delivery charged on" hint="Leave empty to keep the old date (or tomorrow if it has passed).">
                <input type="date" name="nextChargeOn" min={minDate} className={INPUT} />
              </Field>
              <SubmitButton size="sm" pendingLabel="Resuming…">
                Resume
              </SubmitButton>
            </ActionForm>
          ),
        },
        {
          id: 'cancel',
          label: 'Cancel subscription',
          danger: true,
          show: active || paused,
          render: (done) => (
            <ActionForm action={action} onResult={done} className="space-y-3">
              {hidden('cancel')}
              <p className="text-sm text-ink-2">No more deliveries. Orders already sent aren’t affected.</p>
              <ConfirmButton danger size="sm" question="Cancel for good?" confirmLabel="Yes, cancel it">
                Cancel subscription
              </ConfirmButton>
            </ActionForm>
          ),
        },
      ]}
    />
  );
}
