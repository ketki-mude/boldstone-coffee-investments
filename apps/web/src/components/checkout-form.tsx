'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  FREQUENCY_LABEL,
  GRIND_LABEL,
  PAYMENT_LABEL,
  deliveryZones,
  formatMoney,
  type CheckoutRequest,
  type DeliveryZoneId,
  type OrderConfirmation,
  type PaymentMethod,
} from '@boldstone/shared';
import { useCart } from '@/lib/cart';
import { cn, weight } from '@/lib/format';
import { IconCheck } from './icons';
import { ProductBag } from './product-bag';
import { buttonClass } from './ui';

const DISTRICTS = [
  'Kampala',
  'Wakiso',
  'Mukono',
  'Fort Portal City',
  'Kabarole',
  'Bunyangabu',
  'Kyenjojo',
  'Kamwenge',
  'Kyegegwa',
  'Bundibugyo',
  'Kasese',
  'Mbarara',
  'Masaka',
  'Jinja',
  'Mbale',
  'Gulu',
  'Hoima',
  'Mubende',
  'Lira',
  'Arua',
];

const PAYMENTS: { id: PaymentMethod; detail: string; available: boolean }[] = [
  { id: 'mtn-momo', detail: 'We send a payment request to your phone', available: true },
  { id: 'airtel-money', detail: 'We send a payment request to your phone', available: true },
  { id: 'cash-on-delivery', detail: 'Cash or mobile money when it arrives', available: true },
  // Card payments switch on once the payment gateway is live (after company registration).
];

function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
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

const INPUT =
  'h-12 w-full rounded-[3px] border border-line-2 bg-white/70 px-3.5 text-[0.9375rem] text-ink placeholder:text-ink-3/80 transition-colors focus:border-ink focus:bg-white focus:outline-none';

function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-3 font-display text-2xl">
      <span className="grid size-7 place-items-center rounded-full bg-ink font-mono text-xs text-paper">{n}</span>
      {title}
    </h2>
  );
}

export function CheckoutForm() {
  const router = useRouter();
  const { lines, totals, clear } = useCart();
  const [zone, setZone] = useState<DeliveryZoneId>('kampala');
  const [payment, setPayment] = useState<PaymentMethod>('mtn-momo');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', district: '', area: '', directions: '', gift: '', company: '', tin: '' });
  const [showGift, setShowGift] = useState(false);
  const [isBusiness, setIsBusiness] = useState(false);
  const [wantsInvoice, setWantsInvoice] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const t = totals(zone);
  const hasSubscription = lines.some((l) => l.purchase === 'subscription');
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <p className="font-display text-3xl">Your bag is empty</p>
        <p className="mt-3 text-ink-2">Add a coffee to get started.</p>
        <Link href="/shop" className={buttonClass('primary', 'md', 'mt-6')}>
          Browse coffee
        </Link>
      </div>
    );
  }

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = 'Please enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Please enter a valid email';
    if (form.phone.replace(/\D/g, '').length < 9) e.phone = 'Please enter a valid phone number';
    if (zone !== 'pickup' && !form.district.trim()) e.district = 'Please enter your district or town';
    if (zone !== 'pickup' && !form.area.trim()) e.area = 'Please enter your area or street';
    if (isBusiness && form.company.trim().length < 2) e.company = 'Please enter your business name';
    if (isBusiness && form.tin.trim() && !/^[0-9]{10}$/.test(form.tin.replace(/\s/g, ''))) e.tin = 'A TIN is the 10-digit number on your URA certificate';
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
    setSubmitting(true);
    const body: CheckoutRequest = {
      lines,
      customer: { fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() },
      delivery: { zone, district: form.district.trim(), area: form.area.trim(), directions: form.directions.trim() || undefined },
      payment,
      giftMessage: showGift && form.gift.trim() ? form.gift.trim() : undefined,
      business: isBusiness
        ? { companyName: form.company.trim(), tin: form.tin.replace(/\s/g, '') || undefined, invoice: wantsInvoice }
        : undefined,
    };
    try {
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? 'Something went wrong. Please try again.');
      const order = data as OrderConfirmation;
      try {
        sessionStorage.setItem('boldstone.lastOrder', JSON.stringify({ order, lines, customer: body.customer, zone, business: body.business }));
      } catch {
        /* ignore */
      }
      clear();
      router.push(`/order/${order.orderNumber}`);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong.');
      setSubmitting(false);
    }
  };

  const summary = (
    <div>
      <ul className="divide-y divide-line">
        {t.lines.map(({ line, product, variant, lineTotal, discount }) => (
          <li key={line.key} className="flex gap-4 py-4">
            <div className="relative w-14 shrink-0">
              <ProductBag product={product} weightGrams={variant.weightGrams} shadow={false} idSuffix="-co" className="w-full" />
              <span className="tabular absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink font-mono text-[0.625rem] text-paper">
                {line.quantity}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-tight">{product.name}</p>
              <p className="mt-0.5 text-sm text-ink-3">
                {weight(variant.weightGrams)} · {GRIND_LABEL[line.grind].split(' (')[0]}
              </p>
              {line.frequency && <p className="mt-0.5 text-xs text-leaf">Subscription · {FREQUENCY_LABEL[line.frequency]}</p>}
            </div>
            <p className="tabular text-sm">{formatMoney({ ...lineTotal, amount: lineTotal.amount - discount.amount })}</p>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-line pt-4 text-[0.9375rem]">
        <div className="flex justify-between text-ink-2">
          <dt>Subtotal</dt>
          <dd className="tabular">{formatMoney(t.subtotal)}</dd>
        </div>
        {t.discount.amount > 0 && (
          <div className="flex justify-between text-leaf">
            <dt>Subscription savings</dt>
            <dd className="tabular">−{formatMoney(t.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between text-ink-2">
          <dt>Delivery</dt>
          <dd className="tabular">{t.deliveryFee.amount === 0 ? 'Free' : formatMoney(t.deliveryFee)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-lg">
          <dt className="font-medium">Total</dt>
          <dd className="tabular font-medium">{formatMoney(t.total)}</dd>
        </div>
      </dl>
      {hasSubscription && (
        <p className="mt-4 rounded-[3px] bg-leaf-3/60 px-3.5 py-3 text-sm text-ink-2">
          Subscription bags renew automatically. We’ll remind you 3 days before each charge — skip, change or cancel any time.
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      {/* Mobile summary toggle */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setSummaryOpen((o) => !o)}
          className="flex w-full items-center justify-between rounded-[3px] border border-line-2 bg-paper-2/60 px-4 py-3.5"
          aria-expanded={summaryOpen}
        >
          <span className="text-sm font-medium">{summaryOpen ? 'Hide' : 'Show'} order summary</span>
          <span className="tabular font-medium">{formatMoney(t.total)}</span>
        </button>
        {summaryOpen && <div className="px-1 pt-2">{summary}</div>}
      </div>

      <div className="space-y-12 lg:col-span-7">
        <p className="flex items-start gap-2.5 rounded-[3px] bg-leaf-3/50 px-4 py-3 text-sm text-ink-2">
          <IconCheck size={17} className="mt-0.5 shrink-0 text-leaf" />
          <span>
            <strong className="font-medium text-ink">No account needed.</strong> Check out as a guest — we only ask for what we need to deliver
            your coffee.
          </span>
        </p>

        <section className="space-y-5">
          <StepTitle n={1} title="Your details" />
          <Field label="Full name" error={errors.fullName}>
            <input className={INPUT} value={form.fullName} onChange={set('fullName')} autoComplete="name" data-error={!!errors.fullName} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Phone" hint="For delivery & MoMo" error={errors.phone}>
              <input
                className={INPUT}
                value={form.phone}
                onChange={set('phone')}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="07xx xxx xxx"
                data-error={!!errors.phone}
              />
            </Field>
            <Field label="Email" hint="For your receipt" error={errors.email}>
              <input
                className={INPUT}
                value={form.email}
                onChange={set('email')}
                type="email"
                autoComplete="email"
                inputMode="email"
                data-error={!!errors.email}
              />
            </Field>
          </div>

          {/* Business purchase: off by default, so home buyers never see these fields */}
          <div className="rounded-[3px] border border-line-2">
            <label className="flex cursor-pointer items-start gap-3 px-4 py-3.5">
              <input
                type="checkbox"
                checked={isBusiness}
                onChange={(e) => setIsBusiness(e.target.checked)}
                className="mt-0.5 size-[1.15rem] shrink-0 accent-ink"
              />
              <span>
                <span className="block font-medium">This is a business purchase</span>
                <span className="block text-sm text-ink-3">Add your business name and get a tax invoice.</span>
              </span>
            </label>
            {isBusiness && (
              <div className="grid gap-5 border-t border-line px-4 pb-4 pt-4 sm:grid-cols-2">
                <Field label="Business name" error={errors.company} className="sm:col-span-2">
                  <input
                    className={INPUT}
                    value={form.company}
                    onChange={set('company')}
                    autoComplete="organization"
                    data-error={!!errors.company}
                  />
                </Field>
                <Field label="TIN" hint="Optional · 10 digits" error={errors.tin}>
                  <input
                    className={INPUT}
                    value={form.tin}
                    onChange={set('tin')}
                    inputMode="numeric"
                    placeholder="e.g. 1000123456"
                    data-error={!!errors.tin}
                  />
                </Field>
                <label className="flex items-center gap-3 self-end pb-3 text-sm sm:pb-3.5">
                  <input
                    type="checkbox"
                    checked={wantsInvoice}
                    onChange={(e) => setWantsInvoice(e.target.checked)}
                    className="size-[1.1rem] accent-ink"
                  />
                  Email me a tax invoice
                </label>
                <p className="text-sm text-ink-3 sm:col-span-2">
                  Buying every month?{' '}
                  <Link href="/wholesale" className="font-medium text-ink underline underline-offset-2">
                    Apply for wholesale prices
                  </Link>
                  .
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="space-y-5">
          <StepTitle n={2} title="Delivery" />
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Delivery option">
            {deliveryZones.map((z) => {
              const active = zone === z.id;
              const free = z.id !== 'upcountry' && t.freeDeliveryRemaining.amount === 0;
              return (
                <button
                  key={z.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setZone(z.id)}
                  className={cn(
                    'flex flex-col rounded-[3px] border px-4 py-3.5 text-left transition-colors',
                    active ? 'border-ink bg-white/60' : 'border-line-2 hover:border-ink/50',
                  )}
                >
                  <span className="flex w-full items-start justify-between gap-3">
                    <span className="font-medium">{z.name}</span>
                    <span className="tabular shrink-0 text-sm">{z.fee.amount === 0 || free ? 'Free' : formatMoney(z.fee)}</span>
                  </span>
                  <span className="mt-0.5 text-sm text-ink-3">{z.detail}</span>
                  <span className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-leaf">{z.eta}</span>
                </button>
              );
            })}
          </div>

          {zone !== 'pickup' && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="District or town" error={errors.district}>
                <input
                  className={INPUT}
                  value={form.district}
                  onChange={set('district')}
                  list="ug-districts"
                  autoComplete="address-level2"
                  data-error={!!errors.district}
                />
                <datalist id="ug-districts">
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </Field>
              <Field label="Area / street" error={errors.area}>
                <input
                  className={INPUT}
                  value={form.area}
                  onChange={set('area')}
                  autoComplete="address-line1"
                  placeholder="e.g. Ntinda, Kigoowa Road"
                  data-error={!!errors.area}
                />
              </Field>
              <Field label="Nearest landmark" hint="Optional" className="sm:col-span-2">
                <input className={INPUT} value={form.directions} onChange={set('directions')} placeholder="e.g. opposite the primary school, blue gate" />
              </Field>
            </div>
          )}

          <div>
            <button type="button" onClick={() => setShowGift((s) => !s)} className="text-sm font-medium underline underline-offset-4" aria-expanded={showGift}>
              {showGift ? 'Remove gift message' : 'Sending it as a gift? Add a note'}
            </button>
            {showGift && (
              <textarea
                className={cn(INPUT, 'mt-3 h-24 resize-none py-3')}
                maxLength={240}
                value={form.gift}
                onChange={set('gift')}
                placeholder="We’ll handwrite it on a card in the box."
              />
            )}
          </div>
        </section>

        <section className="space-y-5">
          <StepTitle n={3} title="Payment" />
          <div className="grid gap-2" role="radiogroup" aria-label="Payment method">
            {PAYMENTS.map((p) => {
              const active = payment === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!p.available}
                  onClick={() => setPayment(p.id)}
                  className={cn(
                    'flex items-center gap-4 rounded-[3px] border px-4 py-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                    active ? 'border-ink bg-white/60' : 'border-line-2 hover:border-ink/50',
                  )}
                >
                  <span className={cn('grid size-[1.1rem] shrink-0 place-items-center rounded-full border', active ? 'border-ink' : 'border-line-2')}>
                    {active && <span className="size-2 rounded-full bg-ink" />}
                  </span>
                  <span className="flex-1">
                    <span className="block font-medium">{PAYMENT_LABEL[p.id]}</span>
                    <span className="block text-sm text-ink-3">{p.detail}</span>
                  </span>
                  <PaymentMark id={p.id} />
                </button>
              );
            })}
          </div>
          {(payment === 'mtn-momo' || payment === 'airtel-money') && (
            <p className="flex items-start gap-2 text-sm text-ink-2">
              <IconCheck size={16} className="mt-0.5 shrink-0 text-leaf" />
              After you place the order, approve the request on {form.phone || 'your phone'} with your PIN. We start roasting once it’s paid.
            </p>
          )}
        </section>

        {serverError && (
          <p className="rounded-[3px] border border-cherry/40 bg-cherry-2/60 px-4 py-3 text-sm text-cherry" role="alert">
            {serverError}
          </p>
        )}

        <div className="border-t border-line pt-8">
          <button type="submit" disabled={submitting} className={buttonClass('primary', 'lg', 'w-full justify-between')}>
            <span>{submitting ? 'Placing your order…' : 'Place order'}</span>
            <span className="tabular">{formatMoney(t.total)}</span>
          </button>
          <p className="mt-3 text-center text-xs text-ink-3">
            By placing your order you agree to our{' '}
            <Link href="/terms" className="underline">
              terms
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="underline">
              privacy policy
            </Link>
            .
          </p>
        </div>
      </div>

      <aside className="hidden lg:col-span-5 lg:block">
        <div className="sticky top-28 rounded-[3px] border border-line bg-paper-2/50 p-6">
          <p className="eyebrow text-ink-3">Order summary</p>
          {summary}
        </div>
      </aside>
    </form>
  );
}

function PaymentMark({ id }: { id: PaymentMethod }) {
  if (id === 'mtn-momo')
    return <span className="rounded-[2px] bg-[#ffcc00] px-1.5 py-0.5 font-mono text-[0.625rem] font-medium tracking-[0.06em] text-[#1b1b1b]">MoMo</span>;
  if (id === 'airtel-money')
    return <span className="rounded-[2px] bg-[#e40000] px-1.5 py-0.5 font-mono text-[0.625rem] font-medium tracking-[0.06em] text-white">airtel</span>;
  if (id === 'card') return <span className="font-mono text-[0.625rem] tracking-[0.06em] text-ink-3">VISA · MC</span>;
  return <span className="font-mono text-[0.625rem] tracking-[0.06em] text-ink-3">CASH</span>;
}
