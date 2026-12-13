import type { Metadata } from 'next';
import Link from 'next/link';
import { FREQUENCY_LABEL, type SubscriptionTab, type SubscriptionView, formatMoney } from '@boldstone/shared';
import { SectionTabs } from '@/components/admin/admin-nav';
import { Cell, Empty, PageHeader, Row, SearchForm, Table, Tabs } from '@/components/admin/ui';
import { SubscriptionStatusBadge } from './status-badge';
import { fmtDate, grindLabel, sizeLabel } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Subscriptions' };

const TABS: { id: SubscriptionTab; label: string }[] = [
  { id: 'active', label: 'Active' },
  { id: 'attention', label: 'Payment failed' },
  { id: 'paused', label: 'Paused' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default async function SubscriptionsPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { tab: rawTab, q } = await searchParams;
  const tab = (TABS.some((t) => t.id === rawTab) ? rawTab : 'active') as SubscriptionTab;
  const query = new URLSearchParams({ tab, ...(q ? { q } : {}) });
  const data = await staffGet<{ items: SubscriptionView[]; counts: Record<SubscriptionTab, number> }>(`/admin/subscriptions?${query}`);
  const hrefFor = (id: string) => `/admin/subscriptions?${new URLSearchParams({ tab: id, ...(q ? { q } : {}) })}`;

  return (
    <>
      <SectionTabs group="customers" />
      <PageHeader title="Subscriptions" />
      <Tabs tabs={TABS.map((t) => ({ ...t, count: data.counts[t.id] }))} active={tab} hrefFor={hrefFor} />
      <SearchForm placeholder="Customer name or email" defaultValue={q} hidden={{ tab }} />
      {tab === 'attention' && data.items.length > 0 && (
        <p className="mb-4 text-sm text-ink-2">
          The last payment didn’t go through. Each customer was emailed a link to update their card; their coffee is charged and sent
          as soon as they do. Get in touch if it’s been a few days.
        </p>
      )}

      {data.items.length === 0 ? (
        <Empty>{q ? 'No subscriptions match that search.' : 'Nothing here.'}</Empty>
      ) : (
        <Table head={['Customer', 'Coffee', 'How often', 'Next delivery', 'Status']}>
          {data.items.map((s) => (
            <Row key={s.id}>
              <Cell label="Customer">
                <Link href={`/admin/subscriptions/${s.id}`} className="font-medium underline-offset-2 hover:underline">
                  {s.customer.fullName || s.customer.email}
                </Link>
                <span className="block text-xs text-ink-3">{s.customer.email}</span>
              </Cell>
              <Cell label="Coffee">
                {s.quantity} × {s.productName} {sizeLabel(s.weightGrams)}
                <span className="block text-xs text-ink-3">{grindLabel(s.grind)}</span>
              </Cell>
              <Cell label="How often">{FREQUENCY_LABEL[s.frequency]}</Cell>
              <Cell label="Next delivery" className="tabular">
                {s.status === 'ACTIVE' ? fmtDate(s.nextChargeOn) : '—'}
                <span className="block text-xs text-ink-3">{formatMoney(s.price)}</span>
              </Cell>
              <Cell label="Status">
                <SubscriptionStatusBadge s={s} />
                {s.needsAttention && s.attentionReason && <span className="mt-1 block text-xs text-cherry">{s.attentionReason}</span>}
              </Cell>
            </Row>
          ))}
        </Table>
      )}
    </>
  );
}
