'use client';

import { useState } from 'react';
import { type AdminVariant, formatMoney } from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { IfCan, useStaff } from '@/components/admin/staff-context';
import { INPUT, Panel, ReadOnlyNote, SELECT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';
import { sizeLabel } from '@/lib/admin-format';
import { cn } from '@/lib/format';
import { changeStock, fixCount } from './actions';
import { StockLine } from './stock-line';

/** Add bags: "how many new bags are packed and ready?" */
function AddBagsForm({ variant }: { variant: AdminVariant }) {
  return (
    <ActionForm
      action={changeStock.bind(null, variant.id, 'in')}
      resetOnSuccess
      className="flex flex-wrap items-end gap-2"
    >
      <label className="block">
        <span className="mb-1 block text-sm text-ink-2">New bags packed</span>
        <input name="quantity" type="number" min={1} step={1} required autoFocus className={cn(INPUT, 'w-28')} />
      </label>
      <input type="hidden" name="note" value="" />
      <SubmitButton size="sm" pendingLabel="Adding…">
        Add bags
      </SubmitButton>
    </ActionForm>
  );
}

/** Fix count: type how many bags are really on the shelf; we work out the difference. */
function FixCountForm({ variant }: { variant: AdminVariant }) {
  return (
    <ActionForm
      action={fixCount.bind(null, variant.id, Math.max(0, variant.stock.left))}
      resetOnSuccess
      className="flex flex-wrap items-end gap-2"
    >
      <label className="block">
        <span className="mb-1 block text-sm text-ink-2">Bags on the shelf now</span>
        <input name="counted" type="number" min={0} step={1} required autoFocus className={cn(INPUT, 'w-28')} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm text-ink-2">Why it’s different</span>
        <select name="reason" className={cn(SELECT, 'w-48')} defaultValue="Recount">
          <option>Recount</option>
          <option>Damaged</option>
          <option>Samples or gifts</option>
          <option>Returned</option>
          <option>Other</option>
        </select>
      </label>
      <SubmitButton size="sm" variant="secondary" pendingLabel="Saving…">
        Save count
      </SubmitButton>
    </ActionForm>
  );
}

/** On the coffee list: one size, with a quick "Add bags". */
export function SizeStock({ variant: v }: { variant: AdminVariant }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn(!v.isActive && 'opacity-60')}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm">
          <span className="font-medium">{sizeLabel(v.weightGrams)}</span>
          <span className="text-ink-3"> · {formatMoney(v.price)}</span>
          {!v.isActive && <span className="text-ink-3"> · not on sale</span>}
        </p>
        <IfCan permission="orders" otherwise={null}>
          <button type="button" onClick={() => setOpen((o) => !o)} className={buttonClass(open ? 'ghost' : 'secondary', 'sm')} aria-expanded={open}>
            {open ? 'Close' : 'Add bags'}
          </button>
        </IfCan>
      </div>
      <StockLine variant={v} className="mt-1" />
      {open && (
        <div className="mt-3 rounded-[3px] bg-paper-2/60 p-3">
          <AddBagsForm variant={v} />
        </div>
      )}
    </div>
  );
}

/** On a coffee's page: every size, with Add bags and Fix count. */
export function StockPanel({ variants }: { variants: AdminVariant[] }) {
  const { can } = useStaff();
  const [open, setOpen] = useState<{ id: string; kind: 'add' | 'fix' } | null>(null);
  return (
    <Panel title="Stock">
      <p className="-mt-1 mb-4 text-sm text-ink-3">Counted in bags. Paid orders take their bags off by themselves; cancelled orders put them back.</p>
      <div className="space-y-3">
        {variants.map((v) => (
          <div key={v.id} className="rounded-[3px] border border-line-2 bg-white p-3 sm:p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">
                  {sizeLabel(v.weightGrams)} <span className="font-normal text-ink-3">· {formatMoney(v.price)}</span>
                  {!v.isActive && <span className="ml-2 text-sm font-normal text-ink-3">(not on sale)</span>}
                </p>
                <StockLine variant={v} className="mt-1" />
              </div>
              <IfCan permission="orders" otherwise={null}>
                <div className="flex gap-2">
                  {(['add', 'fix'] as const).map((kind) => {
                    const on = open?.id === v.id && open.kind === kind;
                    return (
                      <button
                        key={kind}
                        type="button"
                        aria-expanded={on}
                        onClick={() => setOpen(on ? null : { id: v.id, kind })}
                        className={buttonClass(on ? 'primary' : kind === 'add' ? 'secondary' : 'ghost', 'sm')}
                      >
                        {kind === 'add' ? 'Add bags' : 'Fix count'}
                      </button>
                    );
                  })}
                </div>
              </IfCan>
            </div>
            {open?.id === v.id && (
              <div className="mt-3 border-t border-line pt-3">
                {open.kind === 'add' ? (
                  <AddBagsForm variant={v} />
                ) : (
                  <FixCountForm variant={v} />
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      {!can('orders') && (
        <div className="mt-4">
          <ReadOnlyNote />
        </div>
      )}
    </Panel>
  );
}
