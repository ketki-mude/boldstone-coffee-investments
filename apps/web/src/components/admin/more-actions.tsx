'use client';

import { type ReactNode, useState } from 'react';
import { cn } from '@/lib/format';
import { FormMessage } from './action-form';
import type { ActionResult } from '@/lib/action-result';

export interface MoreAction {
  id: string;
  label: string;
  /** Leave the action out when it doesn't apply (e.g. no refund left). */
  show?: boolean;
  danger?: boolean;
  /** The form for this action. `done` closes it and shows its message above the list. */
  render: (done: (r: ActionResult) => void) => ReactNode;
}

/**
 * Rare jobs, folded away: a row of plain links; clicking one opens just that form underneath.
 * The everyday job lives in a NextStep box above, not here.
 */
export function MoreActions({ actions, title = 'More actions', intro }: { actions: MoreAction[]; title?: string; intro?: ReactNode }) {
  const visible = actions.filter((a) => a.show !== false);
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  // The open form stays mounted until it reports back, even if its action no longer applies
  // (e.g. "Cancel & refund" after the order is cancelled), so its "done" message isn't lost.
  const current = actions.find((a) => a.id === open);
  if (visible.length === 0 && !current && !notice) return null;
  const done = (r: ActionResult) => {
    if (!r.ok) return;
    setNotice(r);
    setOpen(null);
  };

  return (
    <section className="rounded-[4px] border border-line bg-white/50 p-4 sm:p-5">
      <h2 className="text-[1.05rem] font-semibold">{title}</h2>
      {intro && <p className="mt-1 text-sm text-ink-3">{intro}</p>}
      {notice?.message && (
        <div className="mt-3">
          <FormMessage ok={notice.ok}>{notice.message}</FormMessage>
        </div>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-1 gap-y-1">
        {visible.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              aria-expanded={open === a.id}
              onClick={() => {
                setNotice(null);
                setOpen((cur) => (cur === a.id ? null : a.id));
              }}
              className={cn(
                'rounded-[3px] px-3 py-2 text-sm underline-offset-4 transition-colors',
                open === a.id ? 'bg-ink text-paper' : a.danger ? 'text-cherry hover:bg-cherry/5 hover:underline' : 'text-ink hover:bg-ink/5 hover:underline',
              )}
            >
              {a.label}
            </button>
          </li>
        ))}
      </ul>
      {current && <div className="mt-4 border-t border-line pt-4">{current.render(done)}</div>}
    </section>
  );
}
