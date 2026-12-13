import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { type AccountOrderSummary, FREQUENCY_LABEL, type SubscriptionView, formatMoney } from '@boldstone/shared';
import { LinkButton } from '@/components/ui';
import { fmtDate, sizeLabel } from '@/lib/admin-format';
import { customerGet, getCustomer } from '@/lib/server-api';
import { AccountCard, AccountHeading, OrderProgress, OrderStatusPill } from './account-ui';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };

/** Account home: latest order, subscription and saved details at a glance (like Amazon's "Your Account"). */
export default async function AccountOverview() {
  const [me, orders, subs] = await Promise.all([
    getCustomer(),
    customerGet<AccountOrderSummary[]>('/account/orders', '/account'),
    customerGet<SubscriptionView[]>('/account/subscriptions', '/account'),
  ]);
  if (!me) redirect('/account/sign-in');

  const first = me.fullName.trim().split(/\s+/)[0];
  const latest = orders[0];
  const live = subs.filter((s) => s.status !== 'CANCELLED');
  const sub = live.find((s) => s.needsAttention) ?? live[0];
  const missing = [!me.phone && 'mobile', !me.address && 'delivery address'].filter(Boolean);

  return (
    <>
      <AccountHeading title={first ? `Hi, ${first}` : 'Your account'}>Your orders, subscription and details in one place.</AccountHeading>

      <div className="grid gap-5 md:grid-cols-2">
        <AccountCard
          title={latest ? 'Latest order' : 'Orders'}
          link={orders.length > 1 ? { href: '/account/orders', label: `All orders (${orders.length})` } : undefined}
          className="md:col-span-2"
        >
          {latest ? (
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="min-w-0 flex-1 basis-72">
                <div className="flex flex-wrap items-center gap-3">
                  <OrderStatusPill status={latest.status} refunded={latest.refunded.amount > 0} />
                  <span className="text-sm text-ink-3">
                    {latest.number} · {fmtDate(latest.createdAt)}
                  </span>
                </div>
                <p className="mt-3 text-[1.0625rem] text-ink">{latest.itemsSummary}</p>
                <OrderProgress status={latest.status} className="mt-4 max-w-md" />
              </div>
              <LinkButton href={`/account/orders/${latest.number}`} variant="secondary" size="sm">
                View order
              </LinkButton>
            </div>
          ) : (
            <div>
              <p className="font-display text-xl">No orders yet</p>
              <p className="mt-1.5 max-w-prose text-[0.9375rem] text-ink-2">
                Orders placed with {me.email} show up here, including any you placed as a guest before signing in.
              </p>
              <LinkButton href="/shop" size="sm" className="mt-5" arrow>
                Shop coffee
              </LinkButton>
            </div>
          )}
        </AccountCard>

        <AccountCard title="Subscription" link={sub ? { href: '/account/subscriptions', label: 'Manage' } : undefined}>
          {sub ? (
            <div>
              <p className="font-medium text-ink">{sub.productName}</p>
              <p className="mt-0.5 text-sm text-ink-3">
                {sub.quantity} × {sizeLabel(sub.weightGrams)} · {FREQUENCY_LABEL[sub.frequency]} · {formatMoney(sub.price)}
              </p>
              <p className="mt-3 text-[0.9375rem]">
                {sub.needsAttention ? (
                  <Link href="/account/subscriptions" className="font-medium text-cherry underline underline-offset-2">
                    Payment needed: update your card
                  </Link>
                ) : sub.status === 'PAUSED' ? (
                  <span className="text-ink-2">Paused</span>
                ) : (
                  <span className="text-ink-2">
                    Next charge <strong className="font-medium text-ink">{fmtDate(sub.nextChargeOn)}</strong>
                  </span>
                )}
              </p>
              {live.length > 1 && <p className="mt-2 text-sm text-ink-3">+ {live.length - 1} more</p>}
            </div>
          ) : (
            <div>
              <p className="text-[0.9375rem] text-ink-2">Get your coffee delivered on repeat. Skip, pause or cancel any time from here.</p>
              <Link href="/subscriptions" className="mt-4 inline-block text-sm font-medium underline underline-offset-4">
                How subscriptions work
              </Link>
            </div>
          )}
        </AccountCard>

        <AccountCard title="My details" link={{ href: '/account/details', label: 'Edit' }}>
          <dl className="space-y-2 text-[0.9375rem]">
            <div>
              <dt className="sr-only">Name</dt>
              <dd className="font-medium text-ink">{me.fullName || '—'}</dd>
            </div>
            <div>
              <dt className="sr-only">Mobile</dt>
              <dd className="text-ink-2">{me.phone || 'No mobile saved'}</dd>
            </div>
            <div>
              <dt className="sr-only">Delivery address</dt>
              <dd className="text-ink-2">
                {me.address ? `${me.address.line1}, ${me.address.suburb} ${me.address.state} ${me.address.postcode}` : 'No delivery address saved'}
              </dd>
            </div>
          </dl>
          {missing.length > 0 && (
            <p className="mt-4 rounded-[3px] bg-leaf-3/60 px-3.5 py-2.5 text-sm text-ink-2">
              Add your {missing.join(' and ')} and checkout fills {missing.length > 1 ? 'them' : 'it'} in for you.
            </p>
          )}
        </AccountCard>
      </div>
    </>
  );
}
