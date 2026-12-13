'use client';

import { useState } from 'react';
import type { AdminInquiry, AdminLotListItem, InquiryStageId } from '@boldstone/shared';
import { ActionForm, FormMessage, SubmitButton } from '@/components/admin/action-form';
import { Field, INPUT, NextStep, SELECT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/format';
import { markWon, setStage } from '../actions';

/** Reply, move the enquiry along, or win it (selling green coffee bags in the same step). */
export function EnquiryNextStep({ e, lots }: { e: AdminInquiry; lots: AdminLotListItem[] }) {
  const [winning, setWinning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const open = e.stage !== 'CONTRACTED' && e.stage !== 'LOST';
  const mailto = `mailto:${e.email}?subject=${encodeURIComponent(`Your enquiry ${e.reference}`)}`;
  const openLots = lots.filter((l) => l.bagsAvailable > 0);
  // Lots the buyer asked about come first.
  const sortedLots = [...openLots].sort((a, b) => Number(e.lotCodes.includes(b.code)) - Number(e.lotCodes.includes(a.code)));

  const stageButton = (stage: InquiryStageId, label: string, variant: 'secondary' | 'ghost' = 'secondary') => (
    <ActionForm action={setStage.bind(null, e.id)}>
      <input type="hidden" name="stage" value={stage} />
      <SubmitButton size="sm" variant={variant} pendingLabel="Saving…">
        {label}
      </SubmitButton>
    </ActionForm>
  );

  return (
    <NextStep title={open ? 'Next step' : e.stage === 'CONTRACTED' ? 'Won' : 'Lost'}>
      {notice && (
        <div className="-mt-1 mb-3">
          <FormMessage ok>{notice}</FormMessage>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <a href={mailto} className={buttonClass('primary', 'sm')}>
          Reply by email
        </a>
        {e.stage === 'NEW' && stageButton('SAMPLE_SENT', 'Sample sent')}
        {(e.stage === 'NEW' || e.stage === 'SAMPLE_SENT') && stageButton('NEGOTIATING', 'In talks')}
        {open && (
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setWinning((w) => !w);
            }}
            aria-expanded={winning}
            className={buttonClass(winning ? 'primary' : 'secondary', 'sm')}
          >
            Mark as won…
          </button>
        )}
        {open && stageButton('LOST', 'Mark as lost', 'ghost')}
        {e.stage === 'CONTRACTED' && (
          <button type="button" onClick={() => setWinning((w) => !w)} aria-expanded={winning} className={buttonClass('secondary', 'sm')}>
            Sell more bags to them
          </button>
        )}
        {!open && stageButton('NEGOTIATING', 'Reopen', 'ghost')}
      </div>

      {winning && (
        <ActionForm
          action={markWon.bind(null, e.id)}
          onResult={(r) => {
            if (!r.ok) return;
            setNotice(r.message ?? null);
            setWinning(false);
          }}
          className="mt-4 space-y-3 border-t border-line pt-4">
          <p className="text-sm text-ink-2">
            Did they buy green coffee? Pick the lot and the number of bags: they come off the lot’s count. Leave the lot empty for other
            deals, such as a café buying roasted coffee.
          </p>
          <Field label="Green coffee lot">
            <select name="lotCode" defaultValue={e.lotCodes.find((c) => openLots.some((l) => l.code === c)) ?? ''} className={SELECT}>
              <option value="">No green coffee in this deal</option>
              {sortedLots.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.code}): {l.bagsAvailable} bags left{e.lotCodes.includes(l.code) ? ', asked about' : ''}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
            <Field label="Bags">
              <input type="number" name="bags" min={1} defaultValue={e.volumeBags ?? undefined} className={INPUT} />
            </Field>
            <Field label="Note" hint="Optional, e.g. contract number or shipping month.">
              <input name="note" maxLength={300} className={INPUT} />
            </Field>
          </div>
          <SubmitButton pendingLabel="Saving…">{open ? 'Mark as won' : 'Sell these bags'}</SubmitButton>
        </ActionForm>
      )}
      <p className={cn('mt-3 text-xs text-ink-3', winning && 'hidden')}>
        {open ? 'Move it along as the conversation goes. Notes below are only for staff.' : 'Reopen it if the conversation starts again.'}
      </p>
    </NextStep>
  );
}
