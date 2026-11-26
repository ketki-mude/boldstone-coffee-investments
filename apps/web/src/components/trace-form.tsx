'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { traceRecords } from '@boldstone/shared';
import { cn } from '@/lib/format';
import { IconArrowRight } from './icons';

export function TraceForm({ tone = 'light', className, autoFocus }: { tone?: 'light' | 'dark'; className?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const dark = tone === 'dark';
  const example = traceRecords[0]?.code;

  return (
    <div className={className}>
      <form
        className={cn('flex rounded-[3px] border', dark ? 'border-paper/25 focus-within:border-paper/70' : 'border-ink/25 focus-within:border-ink')}
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (c) router.push(`/trace/${encodeURIComponent(c)}`);
        }}
      >
        <label htmlFor={`trace-${tone}`} className="sr-only">
          Bag code
        </label>
        <input
          id={`trace-${tone}`}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g. BSK-2611-0142"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus={autoFocus}
          className={cn(
            'h-12 min-w-0 flex-1 bg-transparent px-4 font-mono text-sm uppercase tracking-[0.06em] focus:outline-none',
            dark ? 'text-paper placeholder:normal-case placeholder:tracking-normal placeholder:text-paper/40' : 'text-ink placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-3',
          )}
        />
        <button
          type="submit"
          className={cn(
            'm-1 inline-flex items-center gap-2 rounded-[2px] px-4 text-sm font-medium transition-colors',
            dark ? 'bg-paper text-ink hover:bg-white' : 'bg-ink text-paper hover:bg-forest-2',
          )}
        >
          Trace <IconArrowRight size={16} />
        </button>
      </form>
      {example && (
        <p className={cn('mt-2.5 text-sm', dark ? 'text-paper/55' : 'text-ink-3')}>
          No bag yet?{' '}
          <button type="button" onClick={() => router.push(`/trace/${example}`)} className={cn('underline underline-offset-4', dark ? 'hover:text-paper' : 'hover:text-ink')}>
            Try a sample code
          </button>
        </p>
      )}
    </div>
  );
}
