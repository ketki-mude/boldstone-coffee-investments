import type { Metadata } from 'next';
import Link from 'next/link';
import {
  FREQUENCY_LABEL,
  GRIND_LABEL,
  STATE_LABEL,
  type AustralianState,
  type Grind,
  type StaffNoteView,
  type SubscriptionFrequency,
  type SubscriptionView,
  formatMoney,
} from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { ConfirmButton } from '@/components/admin/confirm-button';
import { NotesPanel } from '@/components/admin/notes-panel';
import { IfCan } from '@/components/admin/staff-context';
import { Field, INPUT, KV, Notice, PageHeader, Panel, SELECT } from '@/components/admin/ui';
import { fmtDate, fmtDateTime, grindLabel, sizeLabel, todayIso } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';
import { changeSubscription } from '../actions';
import { SubscriptionStatusBadge } from '../status-badge';

export const metadata: Metadata = { title: 'Subscription' };

const CYCLE_LABEL: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  REMINDED: 'Reminder sent',
  CHARGED: 'Charged',
  FAILED: 'Failed',
  SKIPPED: 'Skipped',
};

export default async function SubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await staffGet<SubscriptionView & { notes: StaffNoteView[] }>(`/admin/subscriptions/${encodeURIComponent(id)}`);
  const action = changeSubscription.bind(null, s.id);
  const tomorrow = new Date(`${todayIso()}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const minDate = tomorrow.toISOString().slice(0, 10);
  const live = s.status !== 'CANCELLED';

  return (
    <>
      <PageHeader
        eyebrow="Subscription"
        title={`${s.productName} ${sizeLabel(s.weightGrams)}`}
        back={{ href: '/admin/subscriptions', label: 'Subscriptions' }}
      >
        <SubscriptionStatusBadge s={s} />
      </PageHeader>

      {s.needsAttention && (
        <div className="mb-5">
          <Notice tone="warn">
            The last payment failed{s.attentionReason ? ` (${s.attentionReason})` : ''}. The customer was emailed a link to update their
            card; as soon as they do, it’s charged and the coffee goes out. If they don’t respond, contact them.
          </Notice>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-5">
          <Panel title="Details">
            <KV
              items={[
                [
                  'Customer',
                  <Link key="c" href={`/admin/customers/${s.customer.id}`} className="underline underline-offset-2">
                    {s.customer.fullName || s.customer.email}
                  </Link>,
                ],
                ['Email', <a key="e" href={`mailto:${s.customer.email}`} className="underline underline-offset-2">{s.customer.email}</a>],
                ['Coffee', `${s.quantity} × ${s.productName} ${sizeLabel(s.weightGrams)}, ${grindLabel(s.grind)}`],
                ['How often', FREQUENCY_LABEL[s.frequency]],
                ['Next charge', s.status === 'ACTIVE' ? fmtDate(s.nextChargeOn) : s.status === 'PAUSED' ? 'Paused' : '—'],
                ['Price', `${formatMoney(s.price)} (${s.discountPct}% subscriber discount)`],
                ['Card', s.hasSavedCard ? 'Saved for renewals' : 'No card saved'],
                [
                  'Delivers to',
                  s.address
                    ? `${s.address.line1}, ${s.address.suburb} ${s.address.state} ${s.address.postcode}${s.address.directions ? ` (${s.address.directions})` : ''}`
                    : '—',
                ],
                ['Started', fmtDateTime(s.createdAt)],
              ]}
            />
          </Panel>

          <Panel title="Deliveries">
            {s.history.length === 0 ? (
              <p className="text-sm text-ink-3">No deliveries yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {s.history.map((h) => (
                  <li key={h.chargeOn} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-[0.9375rem]">
                    <span className="tabular">{fmtDate(h.chargeOn)}</span>
                    <span className={h.status === 'FAILED' ? 'text-cherry' : 'text-ink-2'}>
                      {CYCLE_LABEL[h.status] ?? h.status}
                      {h.orderNumber && (
                        <>
                          {' · '}
                          <Link href={`/admin/orders/${h.orderNumber}`} className="font-mono text-sm underline underline-offset-2">
                            {h.orderNumber}
                          </Link>
                        </>
                      )}
                      {h.note && h.status !== 'SKIPPED' && <span className="block text-xs text-ink-3">{h.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <NotesPanel entity="Subscription" entityId={s.id} notes={s.notes} />
        </div>

        <div className="space-y-5">
          {live ? (
            <IfCan permission="orders" otherwise={<Notice>Your role can see subscriptions but not change them.</Notice>}>
              <Panel title="Change for the customer">
                <p className="mb-4 text-sm text-ink-3">The customer gets an email whenever staff change their subscription.</p>

                <div className="flex flex-wrap gap-2">
                  {s.status === 'ACTIVE' && (
                    <>
                      <ActionForm action={action}>
                        <input type="hidden" name="action" value="skip" />
                        <SubmitButton variant="secondary" size="sm" pendingLabel="Skipping…">
                          Skip next delivery
                        </SubmitButton>
                      </ActionForm>
                      <ActionForm action={action}>
                        <input type="hidden" name="action" value="pause" />
                        <SubmitButton variant="secondary" size="sm" pendingLabel="Pausing…">
                          Pause
                        </SubmitButton>
                      </ActionForm>
                    </>
                  )}
                </div>

                {s.status === 'PAUSED' && (
                  <ActionForm action={action} className="mt-1 space-y-3">
                    <input type="hidden" name="action" value="resume" />
                    <Field label="Resume with a charge on" hint="Leave empty to keep the old date (or tomorrow if it has passed).">
                      <input type="date" name="nextChargeOn" min={minDate} className={INPUT} />
                    </Field>
                    <SubmitButton size="sm" pendingLabel="Resuming…">
                      Resume
                    </SubmitButton>
                  </ActionForm>
                )}

                {s.status === 'ACTIVE' && (
                  <ActionForm action={action} className="mt-5 space-y-3 border-t border-line pt-4">
                    <input type="hidden" name="action" value="change-date" />
                    <Field label="Move the next charge to">
                      <input type="date" name="nextChargeOn" min={minDate} defaultValue={s.nextChargeOn} required className={INPUT} />
                    </Field>
                    <SubmitButton size="sm" variant="secondary">
                      Change date
                    </SubmitButton>
                  </ActionForm>
                )}

                <ActionForm action={action} className="mt-5 space-y-3 border-t border-line pt-4">
                  <input type="hidden" name="action" value="change-item" />
                  <p className="text-sm font-medium text-ink-2">From the next delivery</p>
                  <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
                    <Field label="Beans or ground">
                      <select name="grind" defaultValue={s.grind} className={SELECT}>
                        {(Object.keys(GRIND_LABEL) as Grind[]).map((g) => (
                          <option key={g} value={g}>
                            {GRIND_LABEL[g]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Bags">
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
                  <SubmitButton size="sm" variant="secondary">
                    Save changes
                  </SubmitButton>
                </ActionForm>

                <ActionForm action={action} className="mt-5 space-y-3 border-t border-line pt-4">
                  <input type="hidden" name="action" value="change-address" />
                  <p className="text-sm font-medium text-ink-2">Delivery address</p>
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
                  <SubmitButton size="sm" variant="secondary">
                    Save address
                  </SubmitButton>
                </ActionForm>

                <ActionForm action={action} className="mt-5 border-t border-line pt-4">
                  <input type="hidden" name="action" value="cancel" />
                  <ConfirmButton danger size="sm" question="Cancel for good?" confirmLabel="Yes, cancel it">
                    Cancel subscription
                  </ConfirmButton>
                </ActionForm>
              </Panel>
            </IfCan>
          ) : (
            <Notice>This subscription is cancelled. The customer can start a new one from the shop.</Notice>
          )}
        </div>
      </div>
    </>
  );
}
