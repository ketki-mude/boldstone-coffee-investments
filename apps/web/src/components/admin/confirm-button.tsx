'use client';

import { type ReactNode, useState } from 'react';
import { buttonClass } from '@/components/ui';
import { cn } from '@/lib/format';
import { useActionPending } from './action-form';

/**
 * For things that are hard to undo (refunds, cancelling): the first click asks
 * "Are you sure?" in place, the second click submits the form it's in.
 */
export function ConfirmButton({
  children,
  confirmLabel = 'Yes, do it',
  question = 'Are you sure?',
  danger = false,
  size = 'md',
}: {
  children: ReactNode;
  confirmLabel?: string;
  question?: string;
  danger?: boolean;
  size?: 'sm' | 'md';
}) {
  const [asking, setAsking] = useState(false);
  const pending = useActionPending();
  if (!asking) {
    return (
      <button type="button" className={buttonClass(danger ? 'secondary' : 'primary', size, danger ? 'border-cherry/60 text-cherry hover:bg-cherry hover:text-paper' : '')} onClick={() => setAsking(true)}>
        {children}
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label={question}>
      <span className="text-sm text-ink-2">{question}</span>
      <button type="submit" disabled={pending} className={buttonClass('primary', size, cn(danger && 'bg-cherry hover:bg-cherry-2'))}>
        {pending ? 'Working…' : confirmLabel}
      </button>
      <button type="button" className={buttonClass('ghost', size)} onClick={() => setAsking(false)} disabled={pending}>
        No
      </button>
    </span>
  );
}
