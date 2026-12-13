import type { Metadata } from 'next';
import { FREQUENCY_LABEL, GRIND_LABEL, STATE_LABEL, type SubscriptionView, formatMoney } from '@boldstone/shared';
import { LinkButton } from '@/components/ui';
import { fmtDate, sizeLabel, todayIso } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { customerGet } from '@/lib/server-api';
import { AccountHeading } from '../account-ui';
import { CardUpdate } from './card-update';
import { SubscriptionControls } from './subscription-controls';

export const metadata: Metadata = { title: 'Your subscriptions', robots: { index: false } };

export default async function MySubscriptionsPage() {
  const subs = await customerGet<SubscriptionView[]>('/account/subscriptions', '/account/subscriptions');
  const live = subs.filter((s) => s.status !== 'CANCELLED');
  const ended = subs.filter((s) => s.status === 'CANCELLED');
  const attention = live.some((s) => s.needsAttention);

  const heading = <AccountHeading title="Subscriptions">Skip, change or pause a delivery, or update your card.</AccountHeading>;

  if (subs.length === 0) {
    return (
      <>
        {heading}
        <div className="rounded-[4px] border border-line bg-white/40 p-6 sm:p-8">
          <p className="font-display text-2xl">No subscriptions yet</p>
          <p className="mt-2 max-w-prose text-ink-2">
            Choose “Subscribe” on any coffee to have it delivered on repeat. You can skip, pause or cancel any time from here.
          </p>
          <LinkButton href="/shop" className="mt-6" arrow>
            Choose a coffee
          </LinkButton>
        </div>
      </>
    );
  }

  return (
    <>
      {heading}
    <div className="space-y-8">
      {attention && (
        <div className="rounded-[3px] border border-cherry/40 bg-cherry/5 p-5">
          <p className="font-medium text-cherry">We couldn’t take your last subscription payment</p>
          <p className="mt-1 text-sm text-ink-2">Add a new card below and we’ll charge it straight away and send your coffee.</p>
        </div>
      )}

      {live.map((s) => (
        <article key={s.id} className={cn('rounded-[4px] border p-5', s.needsAttention ? 'border-cherry/40' : 'border-line')}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl">{s.productName}</h2>
              <p className="mt-1 text-ink-2">
                {s.quantity} × {sizeLabel(s.weightGrams)} · {GRIND_LABEL[s.grind]} · {FREQUENCY_LABEL[s.frequency]}
              </p>
            </div>
            <div className="text-right">
              <p className="tabular text-lg">{formatMoney(s.price)}</p>
              <p className="text-xs text-leaf">Includes {s.discountPct}% subscriber saving</p>
            </div>
          </div>
          <p className="mt-4 text-[0.9375rem]">
            {s.status === 'PAUSED' ? (
              <strong>Paused.</strong>
            ) : s.needsAttention ? (
              <strong className="text-cherry">Payment needed: {s.attentionReason}</strong>
            ) : (
              <>
                Next charge: <strong>{fmtDate(s.nextChargeOn)}</strong>. We’ll email you 3 days before.
              </>
            )}
          </p>
          {s.address && (
            <p className="mt-1 text-sm text-ink-3">
              Delivers to {s.address.line1}, {s.address.suburb} {s.address.state} {s.address.postcode}
            </p>
          )}
          <SubscriptionControls sub={s} today={todayIso()} states={Object.entries(STATE_LABEL)} />
        </article>
      ))}

      <section className="rounded-[4px] border border-line p-5">
        <h2 className="font-display text-xl">Payment card</h2>
        <p className="mt-1 text-sm text-ink-2">
          Your subscriptions are charged to the card you saved. Change it here: it’s used for all your subscriptions.
        </p>
        <CardUpdate />
      </section>

      {ended.length > 0 && (
        <section>
          <h2 className="eyebrow text-ink-3">Ended</h2>
          <ul className="mt-2 space-y-1 text-sm text-ink-3">
            {ended.map((s) => (
              <li key={s.id}>
                {s.productName} {sizeLabel(s.weightGrams)} · started {fmtDate(s.createdAt)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
    </>
  );
}
