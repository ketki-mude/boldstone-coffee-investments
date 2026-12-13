'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { RoastView } from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { Collapsible, Field, INPUT, Panel, SELECT, TEXTAREA } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { sizeLabel } from '@/lib/admin-format';
import { recordRoast } from './actions';

export interface CoffeeOption {
  id: string;
  name: string;
  isActive: boolean;
  lotCode?: string;
  /** Sizes on sale, in grams. */
  sizes: number[];
}

export interface LotOption {
  code: string;
  name: string;
}

/**
 * Record a roast → a bag code per size for the labels → (optional) bags packed go into stock.
 * Only the coffee, date and green weight are needed; everything else is filled in or folded away.
 */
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
  const coffee = coffees.find((c) => c.id === coffeeId);
  const onShop = coffees.filter((c) => c.isActive);
  const hidden = coffees.filter((c) => !c.isActive);
  // A coffee with its usual lot set gets it filled in quietly; otherwise staff pick it up front.
  const lotUpFront = Boolean(coffee) && !coffee?.lotCode;

  const lotSelect = (
    <Field label="Green coffee it came from" hint="Links the bag to the farm it was grown on.">
      <select name="lotCode" value={lotCode} onChange={(e) => setLotCode(e.target.value)} className={SELECT}>
        <option value="">Pick a green lot</option>
        {lots.map((l) => (
          <option key={l.code} value={l.code}>
            {l.name} ({l.code})
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <Panel title="Record a roast">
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
        className="space-y-4"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Coffee" className="sm:col-span-3">
            <select
              name="productId"
              required
              value={coffeeId}
              onChange={(e) => {
                setCoffeeId(e.target.value);
                setLotCode(coffees.find((c) => c.id === e.target.value)?.lotCode ?? '');
                setDone(null);
              }}
              className={SELECT}
            >
              <option value="">Pick the coffee you roasted</option>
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
                <optgroup label="Hidden from the shop">
                  {hidden.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </Field>
          <Field label="Roast date">
            <input name="roastedOn" type="date" required defaultValue={today} max={today} className={INPUT} />
          </Field>
          <Field label="Green coffee used (kg)">
            <input name="greenKg" required inputMode="decimal" placeholder="e.g. 12.5" className={INPUT} />
          </Field>
          {lotUpFront && <div className="sm:col-span-3">{lotSelect}</div>}
        </div>

        {coffee && coffee.sizes.length > 0 && (
          <fieldset className="rounded-[3px] border border-line-2 bg-paper-2/40 p-3">
            <legend className="px-1 text-sm font-medium text-ink-2">Bags packed from this roast (optional)</legend>
            <p className="mb-2 text-xs text-ink-3">Fill these in if the bags are packed now. They’re added to stock straight away.</p>
            <div className="flex flex-wrap gap-3">
              {coffee.sizes.map((g) => (
                <label key={g} className="block">
                  <span className="mb-1 block text-sm text-ink-2">{sizeLabel(g)} bags</span>
                  <input name={`bags_${g}`} type="number" min={0} step={1} placeholder="0" className={`${INPUT} w-28`} />
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <Collapsible summary={coffee?.lotCode ? `More details (green lot ${coffee.lotCode}, best before, notes)` : 'More details (best before, notes)'}>
          <div className="grid gap-3 sm:grid-cols-2">
            {!lotUpFront && <div className="sm:col-span-2">{lotSelect}</div>}
            <Field label="Best before" hint="Filled in as 6 months after roasting. Check with the roaster.">
              <input name="bestBefore" type="date" defaultValue={bestBefore} min={today} className={INPUT} />
            </Field>
            <Field label="Roasted coffee (kg)" hint="Optional.">
              <input name="roastedKg" inputMode="decimal" placeholder="e.g. 10.4" className={INPUT} />
            </Field>
            <Field label="Notes" hint="Optional: who roasted, the roast profile, anything unusual." className="sm:col-span-2">
              <textarea name="notes" maxLength={500} className={TEXTAREA} />
            </Field>
          </div>
        </Collapsible>

        <SubmitButton pendingLabel="Recording…">Record roast</SubmitButton>
      </ActionForm>

      {done && (
        <div className="mt-4 rounded-[3px] border border-leaf/30 bg-leaf-3/60 p-4 text-sm">
          <p className="font-medium">
            {done.productName}: roast recorded. Bag codes for the labels:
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
