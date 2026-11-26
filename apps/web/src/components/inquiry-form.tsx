'use client';

import { useState } from 'react';
import type { InquiryConfirmation, InquiryRequest, InquiryType } from '@boldstone/shared';
import { cn } from '@/lib/format';
import { IconCheck } from './icons';
import { buttonClass } from './ui';

const INPUT =
  'h-11 w-full rounded-[3px] border border-line-2 bg-white/70 px-3.5 text-[0.9375rem] text-ink placeholder:text-ink-3/80 focus:border-ink focus:bg-white focus:outline-none';

export function InquiryForm({
  lotCodes,
  defaultType = 'sample',
  allowSample = true,
  onDone,
  compact,
}: {
  lotCodes: string[];
  defaultType?: InquiryType;
  allowSample?: boolean;
  onDone?: (c: InquiryConfirmation) => void;
  compact?: boolean;
}) {
  const [type, setType] = useState<InquiryType>(allowSample ? defaultType : 'quote');
  const [f, setF] = useState({
    company: '',
    contactName: '',
    email: '',
    phone: '',
    country: '',
    roasterType: 'specialty-roaster' as InquiryRequest['roasterType'],
    volumeBags: '',
    message: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<InquiryConfirmation | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  if (done) {
    return (
      <div className="rounded-[3px] border border-leaf/30 bg-leaf-3/50 p-6" role="status">
        <div className="flex items-center gap-3">
          <span className="grid size-8 place-items-center rounded-full bg-leaf text-paper">
            <IconCheck size={18} />
          </span>
          <p className="font-display text-xl">Request received</p>
        </div>
        <p className="mt-3 text-ink-2">{done.nextStep}</p>
        <p className="mt-3 font-mono text-xs uppercase tracking-[0.1em] text-ink-3">Reference {done.reference}</p>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!f.company.trim() || !f.contactName.trim() || !/^\S+@\S+\.\S+$/.test(f.email) || !f.country.trim()) {
      setError('Please fill in company, your name, a valid email and country.');
      return;
    }
    setBusy(true);
    const body: InquiryRequest = {
      type,
      lotCodes,
      company: f.company.trim(),
      contactName: f.contactName.trim(),
      email: f.email.trim(),
      phone: f.phone.trim() || undefined,
      country: f.country.trim(),
      roasterType: f.roasterType,
      volumeBags: f.volumeBags ? Number(f.volumeBags) : undefined,
      message: f.message.trim() || undefined,
    };
    try {
      const res = await fetch('/api/inquiries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? 'Something went wrong.');
      setDone(data as InquiryConfirmation);
      onDone?.(data as InquiryConfirmation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-[3px] border border-line-2 p-1" role="radiogroup" aria-label="Request type">
        {(['sample', 'quote'] as InquiryType[]).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={type === t}
            disabled={t === 'sample' && !allowSample}
            onClick={() => setType(t)}
            className={cn(
              'h-9 rounded-[2px] text-sm font-medium transition-colors disabled:opacity-40',
              type === t ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink',
            )}
          >
            {t === 'sample' ? 'Request samples' : 'Ask for a quote'}
          </button>
        ))}
      </div>

      {lotCodes.length > 0 && (
        <p className="flex flex-wrap gap-1.5">
          {lotCodes.map((c) => (
            <span key={c} className="rounded-[2px] bg-ink/[0.06] px-2 py-0.5 font-mono text-xs">
              {c}
            </span>
          ))}
        </p>
      )}

      <div className={cn('grid gap-3', !compact && 'sm:grid-cols-2')}>
        <input className={INPUT} placeholder="Company *" value={f.company} onChange={set('company')} autoComplete="organization" aria-label="Company" />
        <input className={INPUT} placeholder="Your name *" value={f.contactName} onChange={set('contactName')} autoComplete="name" aria-label="Your name" />
        <input className={INPUT} placeholder="Email *" type="email" value={f.email} onChange={set('email')} autoComplete="email" aria-label="Email" />
        <input className={INPUT} placeholder="Phone / WhatsApp" type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" aria-label="Phone" />
        <input className={INPUT} placeholder="Country *" value={f.country} onChange={set('country')} autoComplete="country-name" aria-label="Country" />
        <select className={INPUT} value={f.roasterType} onChange={set('roasterType')} aria-label="Business type">
          <option value="specialty-roaster">Specialty roaster</option>
          <option value="commercial-roaster">Commercial roaster</option>
          <option value="importer">Importer / trader</option>
          <option value="other">Other</option>
        </select>
      </div>
      {type === 'quote' && (
        <input
          className={INPUT}
          placeholder="Volume you’re looking for (bags)"
          inputMode="numeric"
          value={f.volumeBags}
          onChange={(e) => setF((s) => ({ ...s, volumeBags: e.target.value.replace(/\D/g, '') }))}
          aria-label="Volume in bags"
        />
      )}
      <textarea
        className={cn(INPUT, 'h-24 resize-none py-2.5')}
        placeholder={type === 'sample' ? 'Courier address for samples, or anything we should know' : 'Shipping terms, timing, anything we should know'}
        value={f.message}
        onChange={set('message')}
        aria-label="Message"
      />
      {error && (
        <p className="text-sm text-cherry" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={buttonClass('primary', 'md', 'w-full')}>
        {busy ? 'Sending…' : type === 'sample' ? `Request ${lotCodes.length > 1 ? `${lotCodes.length} samples` : 'sample'}` : 'Send quote request'}
      </button>
      <p className="text-xs text-ink-3">Samples are 200 g of green coffee per lot. We reply within 2 working days (EAT).</p>
    </form>
  );
}
