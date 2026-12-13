'use client';

import { useState } from 'react';
import { IconArrowRight, IconCheck } from './icons';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (done) {
    return (
      <p className="flex items-center gap-2 text-paper" role="status">
        <IconCheck size={18} className="text-sun" /> Thanks — you’ll hear from us after the next harvest update.
      </p>
    );
  }

  return (
    <div className="w-full max-w-md">
    <form
      className="flex w-full max-w-md border-b border-paper/35 focus-within:border-paper"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email address.');
        setBusy(true);
        setError('');
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email }),
        }).catch(() => null);
        setBusy(false);
        if (res?.ok) setDone(true);
        else setError(((await res?.json().catch(() => null)) as { message?: string } | null)?.message ?? 'That didn’t work. Please try again.');
      }}
    >
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <input
        id="newsletter-email"
        type="email"
        required
        autoComplete="email"
        placeholder="Your email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="min-w-0 flex-1 bg-transparent py-3 text-paper placeholder:text-paper/45 focus:outline-none"
      />
      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center gap-2 py-3 pl-4 text-sm font-medium text-paper hover:text-sun disabled:opacity-60"
      >
        Subscribe <IconArrowRight size={16} />
      </button>
    </form>
    {error && (
      <p role="alert" className="mt-2 text-sm text-sun">
        {error}
      </p>
    )}
    </div>
  );
}
