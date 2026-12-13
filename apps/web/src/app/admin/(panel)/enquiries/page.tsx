import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminInquiryListItem, INQUIRY_TYPE_LABEL, type InquiryStageId } from '@boldstone/shared';
import { SectionTabs } from '@/components/admin/admin-nav';
import { IfCan } from '@/components/admin/staff-context';
import { Cell, Empty, PageHeader, Row, SearchForm, Table, Tabs } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { fmtDate } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';
import { StageBadge } from './stage-badge';

export const metadata: Metadata = { title: 'Enquiries' };

/** New → In progress (sample sent, in talks) → Done (won or lost). */
const GROUPS: { id: string; label: string; stages?: InquiryStageId[]; empty: string }[] = [
  { id: 'new', label: 'New', stages: ['NEW'], empty: 'No new enquiries. Wholesale, sample and quote requests from the website show up here.' },
  { id: 'open', label: 'In progress', stages: ['SAMPLE_SENT', 'NEGOTIATING'], empty: 'Nothing in progress.' },
  { id: 'done', label: 'Done', stages: ['CONTRACTED', 'LOST'], empty: 'Nothing won or lost yet.' },
  { id: 'all', label: 'All', empty: 'No enquiries yet.' },
];

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ tab?: string; stage?: string; q?: string }> }) {
  const sp = await searchParams;
  // Old links used ?stage=NEW.
  const tabId = GROUPS.some((g) => g.id === sp.tab) ? sp.tab! : sp.stage === 'NEW' || !sp.q ? 'new' : 'all';
  const group = GROUPS.find((g) => g.id === tabId)!;
  const q = sp.q?.trim() || undefined;
  const data = await staffGet<{ items: AdminInquiryListItem[]; counts: Record<InquiryStageId, number> }>(
    `/admin/enquiries${q ? `?q=${encodeURIComponent(q)}` : ''}`,
  );
  const items = group.stages ? data.items.filter((e) => group.stages!.includes(e.stage)) : data.items;
  const countOf = (g: (typeof GROUPS)[number]) =>
    g.stages ? g.stages.reduce((n, s) => n + data.counts[s], 0) : Object.values(data.counts).reduce((n, c) => n + c, 0);

  return (
    <>
      <SectionTabs group="wholesale" />
      <PageHeader title="Enquiries">
        <IfCan permission="export" otherwise={null}>
          <a href="/admin/export/enquiries" className={buttonClass('ghost', 'sm')}>
            Download all (CSV)
          </a>
        </IfCan>
      </PageHeader>

      <div className="mb-2 flex flex-wrap items-start justify-between gap-x-6">
        <Tabs
          tabs={GROUPS.map((g) => ({ id: g.id, label: g.label, count: g.id === 'all' ? undefined : countOf(g) }))}
          active={group.id}
          hrefFor={(id) => `/admin/enquiries?${new URLSearchParams({ tab: id, ...(q ? { q } : {}) })}`}
        />
        <SearchForm placeholder="Find: company, name, email or reference" defaultValue={q} hidden={{ tab: 'all' }} />
      </div>

      {items.length === 0 ? (
        <Empty>{q ? 'No enquiries match that search.' : group.empty}</Empty>
      ) : (
        <Table head={['From', 'Wants', 'Received', 'Stage']}>
          {items.map((e) => (
            <Row key={e.id}>
              <Cell label="From">
                <Link href={`/admin/enquiries/${e.id}`} className="font-medium underline-offset-2 hover:underline">
                  {e.company || e.contactName}
                </Link>
                <span className="block text-xs text-ink-3">
                  {e.contactName} · {e.country}
                </span>
              </Cell>
              <Cell label="Wants">
                {INQUIRY_TYPE_LABEL[e.type]}
                {e.lotCodes.length > 0 && <span className="block text-xs text-ink-3">Lots {e.lotCodes.join(', ')}</span>}
              </Cell>
              <Cell label="Received" className="whitespace-nowrap">
                {fmtDate(e.createdAt)}
              </Cell>
              <Cell label="Stage">
                <StageBadge stage={e.stage} />
              </Cell>
            </Row>
          ))}
        </Table>
      )}
    </>
  );
}
