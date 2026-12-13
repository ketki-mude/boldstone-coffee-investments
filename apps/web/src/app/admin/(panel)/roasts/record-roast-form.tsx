'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { RoastView } from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { Field, INPUT, Panel, SELECT, TEXTAREA } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { sizeLabel } from '@/lib/admin-format';
import { recordRoast } from './actions';

export interface CoffeeOption {
  id: string;
  name: string;
  isActive: boolean;
  lotCode?: string;
}

export interface LotOption {
  code: string;
  name: string;
}

/** Record a roast → trace codes for each bag size → print bag labels. */
export function RecordRoastForm({
  coffees,
  lots,
  today,
  bestBefore,
}: {
  coffees: CoffeeOption[];
  lots: LotOption[];
  today: string;
  bestBefore: string;
}) {
  const [coffeeId, setCoffeeId] = useState('');
  const [lotCode, setLotCode] = useState('');
  const [done, setDone] = useState<RoastView | null>(null);
  const onShop = coffees.filter((c) => c.isActive);
  const hidden = coffees.filter((c) => !c.isActive);

  return (
    <Panel title="Record a roast">
      <p className="mb-4 text-sm text-ink-2">
        Record each roast when it’s done. It creates a trace code for every bag size; print the bag labels, and when orders
        are packed each bag gets the code of the latest roast.
      </p>
      <ActionForm
        action={recordRoast}
        resetOnSuccess
        onResult={(r: ActionResult) => {
          if (r.ok && r.data) {
            setDone(r.data as RoastView);
            setCoffeeId('');
            setLotCode('');
          }
        }}
        className="space-y-3"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Coffee">
            <select
              name="productId"
              required
              value={coffeeId}
              onChange={(e) => {
                setCoffeeId(e.target.value);
                const lot = coffees.find((c) => c.id === e.target.value)?.lotCode;
                if (lot) setLotCode(lot);
              }}
              className={SELECT}
            >
              <option value="">Pick a coffee</option>
              {onShop.length > 0 && (
                <optgroup label="On the shop">
                  {onShop.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {hidden.length > 0 && (
                <optgroup label="Hidden">
                  {hidden.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </Field>
          <Field label="Green lot roasted" hint="The lot links the bag to its farm.">
            <select name="lotCode" required value={lotCode} onChange={(e) => setLotCode(e.target.value)} className={SELECT}>
              <option value="">Pick a lot</option>
              {lots.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code} · {l.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Roast date">
            <input name="roastedOn" type="date" required defaultValue={today} max={today} className={INPUT} />
          </Field>
          <Field label="Best before" hint="Check with the roaster.">
            <input name="bestBefore" type="date" required defaultValue={bestBefore} min={today} className={INPUT} />
          </Field>
          <Field label="Green coffee (kg)">
            <input name="greenKg" required inputMode="decimal" placeholder="e.g. 12.5" className={INPUT} />
          </Field>
          <Field label="Roasted coffee (kg)" hint="Optional.">
            <input name="roastedKg" inputMode="decimal" placeholder="e.g. 10.4" className={INPUT} />
          </Field>
        </div>
        <Field label="Notes" hint="Optional: roast profile, who roasted, anything unusual.">
          <textarea name="notes" maxLength={500} className={TEXTAREA} />
        </Field>
        <SubmitButton pendingLabel="Recording…">Record roast</SubmitButton>
      </ActionForm>

      {done && (
        <div className="mt-4 rounded-[3px] border border-leaf/30 bg-leaf-3/60 p-3 text-sm">
          <p className="font-medium">
            {done.productName}, roast {done.code}
          </p>
          <ul className="mt-1 space-y-0.5">
            {done.traceCodes.map((t) => (
              <li key={t.code}>
                {sizeLabel(t.weightGrams)}: <span className="font-mono">{t.code}</span>
              </li>
            ))}
          </ul>
          <Link href={`/admin/roasts/${done.code}/labels`} className={buttonClass('primary', 'sm', 'mt-3')}>
            Print bag labels
          </Link>
        </div>
      )}
    </Panel>
  );
}
