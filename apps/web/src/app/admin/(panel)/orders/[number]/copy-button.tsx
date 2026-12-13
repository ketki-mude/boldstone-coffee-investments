'use client';

import { useState } from 'react';

/** Copies text (e.g. the delivery address for a courier form). */
export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="rounded-[3px] px-2 py-1 text-sm text-ink-2 underline hover:bg-ink/5 hover:text-ink"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked: nothing to do */
        }
      }}
    >
      {done ? 'Copied' : label}
    </button>
  );
}
