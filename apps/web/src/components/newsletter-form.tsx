'use client';

import { useState } from 'react';
import { IconArrowRight, IconCheck } from './icons';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p className="flex items-center gap-2 text-paper" role="status">
        <IconCheck size={18} className="text-sun" /> Thanks — you’ll hear from us after the next harvest update.
      </p>
    );
  }

  return (
    <form
      className="flex w-full max-w-md border-b border-paper/35 focus-within:border-paper"
      onSubmit={(e) => {
        e.preventDefault();
        if (/^\S+@\S+\.\S+$/.test(email)) setDone(true);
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
      <button type="submit" className="inline-flex items-center gap-2 py-3 pl-4 text-sm font-medium text-paper hover:text-sun">
        Subscribe <IconArrowRight size={16} />
      </button>
    </form>
  );
}
