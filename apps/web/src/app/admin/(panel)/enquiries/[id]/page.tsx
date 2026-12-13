import type { Metadata } from 'next';
import Link from 'next/link';
import { type AdminInquiry, type AdminLotListItem, INQUIRY_TYPE_LABEL } from '@boldstone/shared';
import { ActionForm } from '@/components/admin/action-form';
import { ConfirmButton } from '@/components/admin/confirm-button';
import { NotesPanel } from '@/components/admin/notes-panel';
import { IfCan } from '@/components/admin/staff-context';
import { Timeline } from '@/components/admin/timeline';
import { Badge, Collapsible, KV, PageHeader, Panel } from '@/components/admin/ui';
import { fmtDate, fmtDateTime } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';
import { cancelAllocation } from '../actions';
import { StageBadge } from '../stage-badge';
import { EnquiryNextStep } from './enquiry-actions';

export const metadata: Metadata = { title: 'Enquiry' };

const label = (v?: string) => (v ? v.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()) : undefined);

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [e, lots] = await Promise.all([
    staffGet<AdminInquiry>(`/admin/enquiries/${encodeURIComponent(id)}`),
    staffGet<AdminLotListItem[]>('/admin/lots'),
  ]);
  const activeBags = e.allocations.filter((a) => a.status === 'ACTIVE').reduce((n, a) => n + a.bags, 0);

  return (
    <>
      <PageHeader eyebrow={`${INQUIRY_TYPE_LABEL[e.type]} · ${e.reference}`} title={e.company || e.contactName} back={{ href: '/admin/enquiries', label: 'Enquiries' }}>
        <StageBadge stage={e.stage} />
      </PageHeader>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-5">
          <Panel title="From">
            <KV
              items={[
                ['Contact', e.contactName],
                ['Email', <a key="e" href={`mailto:${e.email}?subject=${encodeURIComponent(`Your enquiry ${e.reference}`)}`} className="underline underline-offset-2">{e.email}</a>],
                ['Phone', e.phone ? <a key="p" href={`tel:${e.phone.replace(/[^\d+]/g, '')}`} className="underline underline-offset-2">{e.phone}</a> : undefined],
                ['Country', e.country],
                ['Location', e.location],
                ['Business', label(e.businessType)],
                ['Roaster type', label(e.roasterType)],
                ['Lots asked about', e.lotCodes.length ? e.lotCodes.join(', ') : undefined],
                ['Bags wanted', e.volumeBags !== undefined ? String(e.volumeBags) : undefined],
                ['Roasted per month', e.monthlyKg !== undefined ? `${e.monthlyKg} kg` : undefined],
                ['Received', fmtDateTime(e.createdAt)],
              ]}
            />
            {e.message && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="mb-1.5 text-sm text-ink-3">Message</p>
                <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed">{e.message}</p>
              </div>
            )}
          </Panel>

          {e.allocations.length > 0 && (
          <Panel title="Green coffee sold to them" actions={activeBags > 0 ? <span className="text-sm text-ink-3">{activeBags} bags in all</span> : undefined}>
            {(
              <ul className="divide-y divide-line">
                {e.allocations.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <div className={a.status === 'CANCELLED' ? 'text-ink-3 line-through decoration-ink-3/50' : ''}>
                      <span className="tabular font-medium">{a.bags} bags</span> of{' '}
                      <Link href={`/admin/lots/${a.lotCode}`} className="font-mono text-sm underline underline-offset-2">
                        {a.lotCode}
                      </Link>{' '}
                      <span className="text-ink-3">({a.lotName})</span>
                      <span className="block text-xs text-ink-3">
                        For {a.buyerName} · {fmtDate(a.createdAt)}
                        {a.note ? ` · ${a.note}` : ''}
                      </span>
                    </div>
                    {a.status === 'ACTIVE' ? (
                      <IfCan permission="orders" otherwise={null}>
                        <ActionForm action={cancelAllocation.bind(null, a.id)}>
                          <ConfirmButton danger size="sm" question="Undo this sale and put the bags back on the lot?" confirmLabel="Yes, undo">
                            Undo
                          </ConfirmButton>
                        </ActionForm>
                      </IfCan>
                    ) : (
                      <Badge>Undone</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          )}

          <Collapsible summary="History: everything that happened to this enquiry">
            <Timeline entries={e.timeline} />
          </Collapsible>
        </div>

        <div className="space-y-5">
          <IfCan permission="orders">
            <EnquiryNextStep e={e} lots={lots} />
          </IfCan>

          <NotesPanel entity="Inquiry" entityId={e.id} notes={e.notes} />
        </div>
      </div>
    </>
  );
}
