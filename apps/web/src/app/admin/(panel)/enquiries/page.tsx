import type { Metadata } from 'next';
import Link from 'next/link';
import {
  type AdminInquiryListItem,
  INQUIRY_STAGES,
  INQUIRY_STAGE_LABEL,
  INQUIRY_TYPE_LABEL,
  type InquiryStageId,
  type InquiryType,
} from '@boldstone/shared';
import { IfCan } from '@/components/admin/staff-context';
import { Cell, Empty, PageHeader, Row, SearchForm, Table, Tabs } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { fmtDate } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { staffGet } from '@/lib/server-api';
import { StageBadge } from './stage-badge';

export const metadata: Metadata = { title: 'Enquiries' };

const TYPES = Object.keys(INQUIRY_TYPE_LABEL) as InquiryType[];

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ stage?: string; type?: string; q?: string }> }) {
  const sp = await searchParams;
  const stage = INQUIRY_STAGES.includes(sp.stage as InquiryStageId) ? (sp.stage as InquiryStageId) : undefined;
  const type = TYPES.includes(sp.type as InquiryType) ? (sp.type as InquiryType) : undefined;
  const q = sp.q?.trim() || undefined;
  const params = (over: Record<string, string | undefined>) => {
    const merged = { stage, type, q, ...over };
    return new URLSearchParams(Object.entries(merged).filter((e): e is [string, string] => Boolean(e[1])));
  };
  const data = await staffGet<{ items: AdminInquiryListItem[]; counts: Record<InquiryStageId, number> }>(`/admin/enquiries?${params({})}`);
  const all = Object.values(data.counts).reduce((n, c) => n + c, 0);

  return (
    <>
      <PageHeader title="Enquiries" eyebrow="Wholesale, samples, quotes and messages">
        <IfCan permission="export">
          <a href="/admin/export/enquiries" className={buttonClass('secondary', 'sm')}>
            Download CSV
          </a>
        </IfCan>
      </PageHeader>

      <Tabs
        tabs={[{ id: 'all', label: 'All', count: all }, ...INQUIRY_STAGES.map((s) => ({ id: s, label: INQUIRY_STAGE_LABEL[s], count: data.counts[s] }))]}
        active={stage ?? 'all'}
        hrefFor={(id) => `/admin/enquiries?${params({ stage: id === 'all' ? undefined : id })}`}
      />

      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="text-ink-3">Type:</span>
        {[undefined, ...TYPES].map((t) => (
          <Link
            key={t ?? 'any'}
            href={`/admin/enquiries?${params({ type: t })}`}
            aria-current={type === t ? 'true' : undefined}
            className={cn('underline-offset-2 hover:underline', type === t ? 'font-medium text-ink underline' : 'text-ink-2')}
          >
            {t ? INQUIRY_TYPE_LABEL[t] : 'Any'}
          </Link>
        ))}
      </div>

      <SearchForm
        placeholder="Reference, company, name or email"
        defaultValue={q}
        hidden={{ ...(stage ? { stage } : {}), ...(type ? { type } : {}) }}
      />

      {data.items.length === 0 ? (
        <Empty>{q ? 'No enquiries match that search.' : 'No enquiries here.'}</Empty>
      ) : (
        <Table head={['Reference', 'Received', 'Type', 'Company', 'Contact', 'Country', 'Lots', 'Stage']}>
          {data.items.map((e) => (
            <Row key={e.id}>
              <Cell label="Reference">
                <Link href={`/admin/enquiries/${e.id}`} className="font-mono text-sm underline underline-offset-2">
                  {e.reference}
                </Link>
              </Cell>
              <Cell label="Received">{fmtDate(e.createdAt)}</Cell>
              <Cell label="Type">{INQUIRY_TYPE_LABEL[e.type]}</Cell>
              <Cell label="Company" className="font-medium">
                {e.company}
              </Cell>
              <Cell label="Contact">
                {e.contactName}
                <span className="block text-xs text-ink-3">{e.email}</span>
              </Cell>
              <Cell label="Country">{e.country}</Cell>
              <Cell label="Lots" className="font-mono text-xs">
                {e.lotCodes.length ? e.lotCodes.join(', ') : '—'}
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
