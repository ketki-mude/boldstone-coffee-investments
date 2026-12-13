'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FormMessage } from '@/components/admin/action-form';
import { INPUT } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui';

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setBusy(true);
        setError('');
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ username: form.get('username'), password: form.get('password') }),
        }).catch(() => null);
        if (res?.ok) {
          router.replace(next);
          router.refresh();
          return;
        }
        setBusy(false);
        setError(((await res?.json().catch(() => null)) as { message?: string } | null)?.message ?? 'Sign-in failed. Please try again.');
      }}
    >
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-ink-2">Username</span>
        <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required className={INPUT} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-ink-2">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className={INPUT} />
      </label>
      <button type="submit" disabled={busy} className={buttonClass('primary', 'md', 'w-full')}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
      {error && <FormMessage ok={false}>{error}</FormMessage>}
      <p className="text-xs text-ink-3">Forgot your password? Ask the owner to reset it from Staff.</p>
    </form>
  );
}
