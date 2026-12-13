'use client';

import Link from 'next/link';
import type { AdminLot } from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { ConfirmButton } from '@/components/admin/confirm-button';
import { IfCan } from '@/components/admin/staff-context';
import { Badge, Cell, Field, INPUT, Panel, Row, Table } from '@/components/admin/ui';
import { fmtDate } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { allocateBags, cancelAllocation } from './actions';
import { BagsLine } from './bags-line';

/** Bags left, who bought them, and "Sell bags to a buyer" for the Orders role. */
export function AllocationsPanel({ lot }: { lot: AdminLot }) {
  return (
    <Panel title="Bags and buyers">
      <BagsLine lot={lot} large />

      <IfCan permission="orders" otherwise={null}>
        {lot.bagsAvailable > 0 ? (
          <ActionForm action={allocateBags.bind(null, lot.code)} resetOnSuccess className="mt-5 rounded-[3px] border border-line-2 bg-white p-3 sm:p-4">
            <p className="text-sm font-medium text-ink-2">Sell bags to a buyer</p>
            <p className="mb-3 text-xs text-ink-3">
              For deals that didn’t come through the website. For website enquiries, use “Mark as won” on the enquiry instead.
            </p>
            <div className="grid gap-3 sm:grid-cols-[8rem_1fr_1fr]">
              <Field label="Bags">
                <input name="bags" type="number" min={1} max={lot.bagsAvailable} step={1} required className={INPUT} />
              </Field>
              <Field label="Buyer">
                <input name="buyerName" required minLength={2} maxLength={120} className={INPUT} placeholder="Company name" />
              </Field>
              <Field label="Note">
                <input name="note" maxLength={300} className={INPUT} placeholder="e.g. contract ref, shipping month" />
              </Field>
            </div>
            <div className="mt-3">
              <SubmitButton size="sm">Sell bags</SubmitButton>
            </div>
          </ActionForm>
        ) : (
          <p className="mt-4 text-sm text-ink-3">Every bag is sold. Undo a sale to free bags up.</p>
        )}
      </IfCan>

      <div className="mt-5">
        {lot.allocations.length === 0 ? (
          <p className="text-sm text-ink-3">No bags sold yet.</p>
        ) : (
          <Table head={['Buyer', 'Bags', 'Enquiry', 'Date', '', '']}>
            {lot.allocations.map((a) => (
              <Row key={a.id} className={cn(a.status === 'CANCELLED' && 'opacity-60')}>
                <Cell label="Buyer">
                  <span className="font-medium">{a.buyerName}</span>
                  {a.note && <span className="block text-sm text-ink-3">{a.note}</span>}
                </Cell>
                <Cell label="Bags" className="tabular font-mono">
                  {a.bags}
                </Cell>
                <Cell label="Enquiry">
                  {a.inquiryId ? (
                    <Link href={`/admin/enquiries/${a.inquiryId}`} className="underline">
                      {a.inquiryReference ?? 'Open'}
                    </Link>
                  ) : (
                    <span className="text-ink-3">—</span>
                  )}
                </Cell>
                <Cell label="Date" className="whitespace-nowrap text-ink-2">
                  {fmtDate(a.createdAt)}
                </Cell>
                <Cell label="Status">
                  <Badge className={a.status === 'ACTIVE' ? 'border-leaf/40 bg-leaf-3 text-leaf' : undefined}>
                    {a.status === 'ACTIVE' ? 'Sold' : `Undone ${fmtDate(a.cancelledAt)}`}
                  </Badge>
                </Cell>
                <Cell>
                  {a.status === 'ACTIVE' && (
                    <IfCan permission="orders" otherwise={null}>
                      <ActionForm action={cancelAllocation.bind(null, a.id)}>
                        <ConfirmButton size="sm" danger question={`Undo this sale and put ${a.bags} bags back on the lot?`} confirmLabel="Yes, undo">
                          Undo
                        </ConfirmButton>
                      </ActionForm>
                    </IfCan>
                  )}
                </Cell>
              </Row>
            ))}
          </Table>
        )}
      </div>
    </Panel>
  );
}
