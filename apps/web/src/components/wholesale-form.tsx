'use client';

import { useState } from 'react';
import type { InquiryConfirmation, InquiryRequest, WholesaleBusinessType } from '@boldstone/shared';
import { cn } from '@/lib/format';
import { IconCheck } from './icons';
import { buttonClass } from './ui';

const INPUT =
  'h-12 w-full rounded-[3px] border border-line-2 bg-white/70 px-3.5 text-[0.9375rem] text-ink placeholder:text-ink-3/80 transition-colors focus:border-ink focus:bg-white focus:outline-none';

const BUSINESS_TYPES: { id: WholesaleBusinessType; label: string }[] = [
  { id: 'cafe', label: 'Café or coffee shop' },
  { id: 'hotel-restaurant', label: 'Hotel, lodge or restaurant' },
  { id: 'office', label: 'Office' },
  { id: 'shop', label: 'Shop or supermarket' },
  { id: 'other', label: 'Something else' },
];

/** Australia first: that's where we roast and deliver. The others are for businesses asking ahead. */
const COUNTRIES = ['Australia', 'New Zealand', 'United States', 'United Kingdom', 'Canada', 'Singapore', 'Uganda', 'Other'];

/** Monthly volume bands — the lower bound is what we store. */
const VOLUMES = [
  { kg: 5, label: '5–10 kg a month' },
  { kg: 10, label: '10–25 kg a month' },
  { kg: 25, label: '25–50 kg a month' },
  { kg: 50, label: 'More than 50 kg a month' },
];

type Fields = 'company' | 'businessType' | 'contactName' | 'phone' | 'email' | 'country' | 'location' | 'monthlyKg' | 'message';

function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="font-medium text-ink">{label}</span>
        {hint && <span className="text-xs text-ink-3">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1.5 block text-sm text-cherry">{error}</span>}
    </label>
  );
}

export function WholesaleForm() {
  const [f, setF] = useState<Record<Fields, string>>({
    company: '',
    businessType: '',
    contactName: '',
    phone: '',
    email: '',
    country: 'Australia',
    location: '',
    monthlyKg: '5',
    message: '',
  });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<InquiryConfirmation | null>(null);
  const set = (k: Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  if (done) {
    return (
      <div className="rounded-[3px] border border-leaf/30 bg-leaf-3/50 p-6 sm:p-8" role="status">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-leaf text-paper">
            <IconCheck size={19} />
          </span>
          <p className="font-display text-2xl">Application received</p>
        </div>
        <p className="mt-4 text-ink-2">{done.nextStep}</p>
        <p className="mt-4 font-mono text-xs uppercase tracking-[0.1em] text-ink-3">Reference {done.reference}</p>
      </div>
    );
  }

  const validate = () => {
    const e: Partial<Record<Fields, string>> = {};
    if (f.company.trim().length < 2) e.company = 'Please enter your business name';
    if (!f.businessType) e.businessType = 'Please choose one';
    if (f.contactName.trim().length < 2) e.contactName = 'Please enter your name';
    if (f.phone.replace(/\D/g, '').length < 9) e.phone = 'Please enter a phone number we can call';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Please enter a valid email';
    if (f.location.trim().length < 2) e.location = 'Where should we deliver?';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError(null);
    if (!validate()) {
      document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setBusy(true);
    const body: InquiryRequest = {
      type: 'wholesale',
      lotCodes: [],
      company: f.company.trim(),
      contactName: f.contactName.trim(),
      email: f.email.trim(),
      phone: f.phone.trim(),
      country: f.country,
      businessType: f.businessType as WholesaleBusinessType,
      monthlyKg: Number(f.monthlyKg),
      location: f.location.trim(),
      message: f.message.trim() || undefined,
    };
    try {
      const res = await fetch('/api/inquiries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? 'Something went wrong. Please try again.');
      setDone(data as InquiryConfirmation);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field label="Business name" error={errors.company} className="sm:col-span-2">
        <input className={INPUT} value={f.company} onChange={set('company')} autoComplete="organization" data-error={!!errors.company} />
      </Field>
      <Field label="Type of business" error={errors.businessType} className="sm:col-span-2">
        <span className="relative block">
          <select className={cn(INPUT, 'appearance-none pr-10', !f.businessType && 'text-ink-3')} value={f.businessType} onChange={set('businessType')} data-error={!!errors.businessType}>
            <option value="" disabled>
              Choose one
            </option>
            {BUSINESS_TYPES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 16 16" className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </Field>
      <Field label="Your name" error={errors.contactName}>
        <input className={INPUT} value={f.contactName} onChange={set('contactName')} autoComplete="name" data-error={!!errors.contactName} />
      </Field>
      <Field label="Phone" hint="We’ll call you" error={errors.phone}>
        <input
          className={INPUT}
          value={f.phone}
          onChange={set('phone')}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="04xx xxx xxx"
          data-error={!!errors.phone}
        />
      </Field>
      <Field label="Email" error={errors.email}>
        <input className={INPUT} value={f.email} onChange={set('email')} type="email" inputMode="email" autoComplete="email" data-error={!!errors.email} />
      </Field>
      <Field label="Country">
        <span className="relative block">
          <select className={cn(INPUT, 'appearance-none pr-10')} value={f.country} onChange={set('country')} autoComplete="country-name">
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 16 16" className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </Field>
      <Field label="City or suburb" error={errors.location}>
        <input className={INPUT} value={f.location} onChange={set('location')} autoComplete="address-level2" placeholder="e.g. Melbourne" data-error={!!errors.location} />
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-medium">How much coffee do you use?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {VOLUMES.map((v) => {
            const active = f.monthlyKg === String(v.kg);
            return (
              <label
                key={v.kg}
                className={cn(
                  'cursor-pointer rounded-[3px] border px-3 py-2.5 text-center text-sm transition-colors',
                  active ? 'border-ink bg-white/70 ring-1 ring-ink' : 'border-line-2 hover:border-ink/50',
                )}
              >
                <input type="radio" name="monthlyKg" value={v.kg} checked={active} onChange={set('monthlyKg')} className="sr-only" />
                {v.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <Field label="Anything else?" hint="Optional" className="sm:col-span-2">
        <textarea
          className={cn(INPUT, 'h-24 resize-none py-3')}
          value={f.message}
          onChange={set('message')}
          maxLength={1000}
          placeholder="e.g. we use an espresso machine and need beans delivered weekly"
        />
      </Field>

      {serverError && (
        <p className="rounded-[3px] border border-cherry/40 bg-cherry-2/60 px-4 py-3 text-sm text-cherry sm:col-span-2" role="alert">
          {serverError}
        </p>
      )}

      <div className="sm:col-span-2">
        <button type="submit" disabled={busy} className={buttonClass('primary', 'lg', 'w-full')}>
          {busy ? 'Sending…' : 'Apply for wholesale'}
        </button>
        <p className="mt-3 text-center text-xs text-ink-3">Free to apply. No minimum contract.</p>
      </div>
    </form>
  );
}
