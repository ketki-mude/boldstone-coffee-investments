'use client';

import { type AdminVariant, formatMoney } from '@boldstone/shared';
import { ActionForm, SubmitButton } from '@/components/admin/action-form';
import { IfCan } from '@/components/admin/staff-context';
import { INPUT, Panel } from '@/components/admin/ui';
import { sizeLabel } from '@/lib/admin-format';
import { changeStock } from './actions';
import { StockLine } from './stock-line';

/** Per size: what's left, plus "Stock in" and "Adjust" for the Orders role. */
export function StockPanel({ variants }: { variants: AdminVariant[] }) {
  return (
    <Panel title="Stock">
      <p className="-mt-1 mb-4 text-sm text-ink-3">
        Counted in bags. Every paid order takes its bags off automatically; cancelled orders put them back.
      </p>
      <div className="space-y-4">
        {variants.map((v) => (
          <div key={v.id} className="rounded-[3px] border border-line-2 bg-white p-3 sm:p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-medium">
                {sizeLabel(v.weightGrams)} <span className="font-normal text-ink-3">· {formatMoney(v.price)} · {v.sku}</span>
                {!v.isActive && <span className="ml-2 text-sm font-normal text-ink-3">(not on sale)</span>}
              </p>
            </div>
            <StockLine variant={v} className="mt-2" />
            <IfCan permission="orders">
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <ActionForm action={changeStock.bind(null, v.id, 'in')} resetOnSuccess className="space-y-2">
                  <p className="text-sm font-medium text-ink-2">Stock in</p>
                  <div className="flex gap-2">
                    <label className="sr-only" htmlFor={`in-q-${v.id}`}>
                      Bags
                    </label>
                    <input id={`in-q-${v.id}`} name="quantity" type="number" min={1} step={1} required placeholder="Bags" className={`${INPUT} w-24`} />
                    <label className="sr-only" htmlFor={`in-n-${v.id}`}>
                      Note
                    </label>
                    <input id={`in-n-${v.id}`} name="note" maxLength={200} placeholder="Note, e.g. roasted 13 Dec" className={INPUT} />
                  </div>
                  <SubmitButton size="sm">Add bags</SubmitButton>
                </ActionForm>
                <ActionForm action={changeStock.bind(null, v.id, 'adjust')} resetOnSuccess className="space-y-2">
                  <p className="text-sm font-medium text-ink-2">Adjust</p>
                  <div className="flex gap-2">
                    <label className="sr-only" htmlFor={`adj-q-${v.id}`}>
                      Bags, plus or minus
                    </label>
                    <input id={`adj-q-${v.id}`} name="quantity" type="number" step={1} required placeholder="−2" className={`${INPUT} w-24`} />
                    <label className="sr-only" htmlFor={`adj-n-${v.id}`}>
                      Reason
                    </label>
                    <input id={`adj-n-${v.id}`} name="note" required maxLength={200} placeholder="Reason: damaged, recount, return…" className={INPUT} />
                  </div>
                  <SubmitButton size="sm" variant="secondary">
                    Adjust
                  </SubmitButton>
                </ActionForm>
              </div>
            </IfCan>
          </div>
        ))}
      </div>
    </Panel>
  );
}
