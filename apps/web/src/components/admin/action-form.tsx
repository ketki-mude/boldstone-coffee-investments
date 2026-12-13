'use client';

import { type ReactNode, createContext, startTransition, useActionState, useContext, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import type { ActionResult } from '@/lib/action-result';
import { cn } from '@/lib/format';
import { buttonClass } from '@/components/ui';

type Action = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

/** Saving state for buttons inside an ActionForm (useFormStatus doesn't see onSubmit-driven actions). */
const PendingContext = createContext(false);
export function useActionPending(): boolean {
  const { pending } = useFormStatus();
  return useContext(PendingContext) || pending;
}

/**
 * A form wired to a server action: disables itself while saving and shows the result
 * ("Saved", or what went wrong) right under the fields.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  onResult,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onResult?: (result: ActionResult) => void;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state) return;
    if (state.ok && resetOnSuccess) ref.current?.reset();
    onResult?.(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  // Submit through onSubmit (not <form action>): React 19 clears a form's fields after an action
  // submit, which would throw away what staff typed when the API says no. Fields only reset on success.
  return (
    <form
      ref={ref}
      className={className}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(data));
      }}
    >
      <PendingContext.Provider value={pending}>
        <fieldset disabled={pending} className="contents">
          {children}
        </fieldset>
      </PendingContext.Provider>
      {state?.message && <FormMessage ok={state.ok}>{state.message}</FormMessage>}
    </form>
  );
}

export function FormMessage({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p
      role={ok ? 'status' : 'alert'}
      className={cn(
        'mt-3 rounded-[3px] border px-3 py-2 text-sm',
        ok ? 'border-leaf/30 bg-leaf-3 text-leaf' : 'border-cherry/30 bg-cherry/5 text-cherry',
      )}
    >
      {children}
    </p>
  );
}

export function SubmitButton({
  children,
  variant = 'primary',
  size = 'md',
  className,
  pendingLabel = 'Saving…',
  name,
  value,
}: {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'paper';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  pendingLabel?: string;
  name?: string;
  value?: string;
}) {
  const pending = useActionPending();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonClass(variant, size, className)}>
      {pending ? pendingLabel : children}
    </button>
  );
}
