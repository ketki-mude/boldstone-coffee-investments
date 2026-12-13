import type { Metadata } from 'next';
import Link from 'next/link';
import { FREQUENCY_LABEL, type StaffNoteView, type SubscriptionView, formatMoney } from '@boldstone/shared';
import { NotesPanel } from '@/components/admin/notes-panel';
import { IfCan } from '@/components/admin/staff-context';
import { KV, Notice, PageHeader, Panel } from '@/components/admin/ui';
import { fmtDate, fmtDateTime, grindLabel, sizeLabel, todayIso } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';
import { changeSubscription } from '../actions';
import { SubscriptionStatusBadge } from '../status-badge';
import { SubscriptionActions } from './subscription-actions';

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
                ['Next delivery charged', s.status === 'ACTIVE' ? fmtDate(s.nextChargeOn) : s.status === 'PAUSED' ? 'Paused' : '—'],
                ['Price', `${formatMoney(s.price)} each delivery (${s.discountPct}% off for subscribing)`],
                ['Card', s.hasSavedCard ? 'Saved' : 'No card saved: the customer needs to add one'],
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
            <IfCan permission="orders">
              <SubscriptionActions s={s} action={action} minDate={minDate} />
            </IfCan>
          ) : (
            <Notice>This subscription is cancelled. The customer can start a new one from the shop.</Notice>
          )}
        </div>
      </div>
    </>
  );
}
