import type { Metadata } from 'next';
import Link from 'next/link';
import {
  type AdminInquiry,
  type AdminLotListItem,
  INQUIRY_STAGES,
  INQUIRY_STAGE_LABEL,
  INQUIRY_TYPE_LABEL,
} from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { ConfirmButton } from '@/components/admin/confirm-button';
import { NotesPanel } from '@/components/admin/notes-panel';
import { IfCan } from '@/components/admin/staff-context';
import { Timeline } from '@/components/admin/timeline';
import { Badge, Field, INPUT, KV, Notice, PageHeader, Panel, SELECT } from '@/components/admin/ui';
import { fmtDate, fmtDateTime } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';
import { allocateBags, cancelAllocation, setStage } from '../actions';
import { StageBadge } from '../stage-badge';

export const metadata: Metadata = { title: 'Enquiry' };

const label = (v?: string) => (v ? v.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()) : undefined);

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [e, lots] = await Promise.all([
    staffGet<AdminInquiry>(`/admin/enquiries/${encodeURIComponent(id)}`),
    staffGet<AdminLotListItem[]>('/admin/lots'),
  ]);
  const openLots = lots.filter((l) => l.bagsAvailable > 0);
  // Lots the buyer asked about come first in the list.
  const sortedLots = [...openLots].sort((a, b) => Number(e.lotCodes.includes(b.code)) - Number(e.lotCodes.includes(a.code)));
  const activeBags = e.allocations.filter((a) => a.status === 'ACTIVE').reduce((n, a) => n + a.bags, 0);

  return (
    <>
      <PageHeader eyebrow={`${INQUIRY_TYPE_LABEL[e.type]} · ${e.reference}`} title={e.company} back={{ href: '/admin/enquiries', label: 'Enquiries' }}>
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

          <Panel title="Green coffee allocated" actions={activeBags > 0 ? <span className="text-sm text-ink-3">{activeBags} bags in total</span> : undefined}>
            {e.allocations.length === 0 ? (
              <p className="text-sm text-ink-3">No bags allocated to this buyer yet.</p>
            ) : (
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
                      <IfCan permission="orders">
                        <ActionForm action={cancelAllocation.bind(null, a.id)}>
                          <ConfirmButton danger size="sm" question="Give these bags back?" confirmLabel="Yes, cancel">
                            Cancel allocation
                          </ConfirmButton>
                        </ActionForm>
                      </IfCan>
                    ) : (
                      <Badge>Cancelled</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Timeline entries={e.timeline} />
        </div>

        <div className="space-y-5">
          <IfCan permission="orders" otherwise={<Notice>Your role can see enquiries but not change them.</Notice>}>
            <Panel title="Stage">
              <ActionForm action={setStage.bind(null, e.id)} className="flex flex-wrap items-end gap-2">
                <Field label="Where this stands" className="min-w-0 flex-1">
                  <select name="stage" defaultValue={e.stage} className={SELECT}>
                    {INQUIRY_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {INQUIRY_STAGE_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </Field>
                <SubmitButton variant="secondary">Save</SubmitButton>
              </ActionForm>
            </Panel>

            <Panel title="Allocate bags">
              {sortedLots.length === 0 ? (
                <p className="text-sm text-ink-3">No green lots have bags left.</p>
              ) : (
                <ActionForm action={allocateBags.bind(null, e.id)} resetOnSuccess className="space-y-3">
                  <p className="text-sm text-ink-3">When a deal is agreed, set the bags aside so they come off the lot’s count.</p>
                  <Field label="Lot">
                    <select name="lotCode" required defaultValue={sortedLots[0]?.code} className={SELECT}>
                      {sortedLots.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.code} · {l.name} · {l.bagsAvailable} left{e.lotCodes.includes(l.code) ? ' (asked about)' : ''}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-[7rem_1fr] xl:grid-cols-1 2xl:grid-cols-[7rem_1fr]">
                    <Field label="Bags">
                      <input type="number" name="bags" min={1} required defaultValue={e.volumeBags ?? undefined} className={INPUT} />
                    </Field>
                    <Field label="For">
                      <input name="buyerName" required defaultValue={e.company} className={INPUT} />
                    </Field>
                  </div>
                  <Field label="Note" hint="Optional, e.g. contract number or shipment month.">
                    <input name="note" className={INPUT} />
                  </Field>
                  <SubmitButton pendingLabel="Allocating…">Allocate bags</SubmitButton>
                </ActionForm>
              )}
            </Panel>
          </IfCan>

          <NotesPanel entity="Inquiry" entityId={e.id} notes={e.notes} />
        </div>
      </div>
    </>
  );
}
