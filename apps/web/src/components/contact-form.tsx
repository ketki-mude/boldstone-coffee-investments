'use client';

import { useState } from 'react';
import { company } from '@boldstone/shared';
import { cn } from '@/lib/format';
import { IconCheck } from './icons';
import { buttonClass } from './ui';

const TOPICS = [
  { v: 'order', l: 'An order or delivery' },
  { v: 'wholesale', l: 'Green coffee / wholesale' },
  { v: 'cafe', l: 'Coffee for a café or office' },
  { v: 'other', l: 'Something else' },
];

const INPUT =
  'h-12 w-full rounded-[3px] border border-line-2 bg-white/70 px-3.5 text-[0.9375rem] text-ink focus:border-ink focus:bg-white focus:outline-none';

export function ContactForm({ initialTopic }: { initialTopic?: string }) {
  const [topic, setTopic] = useState(TOPICS.some((t) => t.v === initialTopic) ? initialTopic! : 'order');
  const [f, setF] = useState({ name: '', email: '', phone: '', message: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  if (state === 'sent') {
    return (
      <div className="rounded-[3px] border border-leaf/30 bg-leaf-3/50 p-8" role="status">
        <span className="grid size-10 place-items-center rounded-full bg-leaf text-paper">
          <IconCheck size={20} />
        </span>
        <p className="mt-4 font-display text-2xl">Thanks, {f.name.split(' ')[0]}.</p>
        <p className="mt-2 text-ink-2">
          We usually reply within 2 working days. For anything urgent, call us on {company.phones[0].number}.
        </p>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email) || !f.message.trim()) {
          setError('Please add your name, a valid email and a message.');
          return;
        }
        setError('');
        setState('sending');
        try {
          const res = await fetch('/api/inquiries', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              type: 'general',
              lotCodes: [],
              company: topic === 'wholesale' || topic === 'cafe' ? 'Business enquiry' : 'Individual',
              contactName: f.name.trim(),
              email: f.email.trim(),
              phone: f.phone.trim() || undefined,
              country: 'Australia',
              message: `[${topic}] ${f.message.trim()}`,
            }),
          });
          if (!res.ok) throw new Error((await res.json())?.message ?? 'Could not send');
          setState('sent');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not send');
          setState('error');
        }
      }}
    >
      <fieldset>
        <legend className="mb-2 text-sm font-medium">What’s it about?</legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t.v}
              type="button"
              onClick={() => setTopic(t.v)}
              aria-pressed={topic === t.v}
              className={cn(
                'h-9 rounded-full border px-4 text-sm transition-colors',
                topic === t.v ? 'border-ink bg-ink text-paper' : 'border-line-2 text-ink-2 hover:border-ink',
              )}
            >
              {t.l}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Name</span>
          <input className={INPUT} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Email</span>
          <input className={INPUT} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 flex justify-between text-sm">
            <span className="font-medium">Phone</span>
            <span className="text-xs text-ink-3">Optional</span>
          </span>
          <input className={INPUT} type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium">Message</span>
          <textarea className={cn(INPUT, 'h-36 resize-none py-3')} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
        </label>
      </div>
      {error && (
        <p className="text-sm text-cherry" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={state === 'sending'} className={buttonClass('primary', 'lg')}>
        {state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
