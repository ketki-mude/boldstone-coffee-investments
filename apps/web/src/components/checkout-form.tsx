'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe, type Appearance, type Stripe, type StripeElements } from '@stripe/stripe-js';
import {
  FREQUENCY_LABEL,
  GRIND_LABEL,
  STATE_LABEL,
  deliveryZones,
  formatMoney,
  isAustralianPhone,
  isAustralianPostcode,
  isValidAbn,
  type AustralianState,
  type CheckoutRequest,
  type OrderConfirmation,
} from '@boldstone/shared';
import { useCart } from '@/lib/cart';
import { cn, weight } from '@/lib/format';
import { CardMarks } from './card-marks';
import { IconCheck } from './icons';
import { ProductBag } from './product-bag';
import { buttonClass } from './ui';

/*
 * Card payments run through Stripe. The card form is Stripe's own (an iframe on our page), so card
 * numbers go straight to Stripe and never touch our servers. Without a publishable key (e.g. the
 * Vercel preview) the checkout still works end-to-end, but nothing is charged.
 */
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = PUBLISHABLE_KEY ? loadStripe(PUBLISHABLE_KEY) : null;

const ZONE = deliveryZones[0];
const STATES = Object.keys(STATE_LABEL) as AustralianState[];

/** Stripe's card form, dressed in the site's colours and type. */
const APPEARANCE: Appearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#0f6e5a',
    colorText: '#141a17',
    colorDanger: '#b23a2b',
    colorBackground: '#ffffff',
    fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
    fontSizeBase: '15px',
    borderRadius: '3px',
  },
  rules: {
    '.Input': { borderColor: '#d9d2c4', boxShadow: 'none' },
    '.Input:focus': { borderColor: '#141a17', boxShadow: 'none' },
    '.Label': { fontWeight: '500' },
  },
};
const FONTS = [{ cssSrc: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500&display=swap' }];

interface StripeApi {
  stripe: Stripe;
  elements: StripeElements;
}

interface Placed {
  order: OrderConfirmation;
  body: CheckoutRequest;
}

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
  'h-12 w-full rounded-[3px] border border-line-2 bg-white/70 px-3.5 text-[0.9375rem] text-ink placeholder:text-ink-3/80 transition-colors focus:border-ink focus:bg-white focus:outline-none disabled:bg-paper-2/60 disabled:text-ink-2';

function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-3 font-display text-2xl">
      <span className="grid size-7 place-items-center rounded-full bg-ink font-mono text-xs text-paper">{n}</span>
      {title}
    </h2>
  );
}

/** Saves what the order page needs to show the receipt (also after a bank's 3-D Secure redirect). */
function remember(placed: Placed, lines: CheckoutRequest['lines']) {
  try {
    sessionStorage.setItem(
      'boldstone.lastOrder',
      JSON.stringify({ order: placed.order, lines, customer: placed.body.customer, zone: placed.body.delivery.zone, business: placed.body.business }),
    );
  } catch {
    /* private mode: the order page shows a shorter receipt */
  }
}

export function CheckoutForm() {
  const { lines, totals } = useCart();
  const t = totals(ZONE.id);
  const hasSubscription = lines.some((l) => l.purchase === 'subscription');

  if (!stripePromise || lines.length === 0 || t.total.amount <= 0) return <CheckoutSteps cardPayments={false} />;

  return (
    <Elements
      stripe={stripePromise}
      options={{
        mode: 'payment',
        amount: t.total.amount,
        currency: t.total.currency.toLowerCase(),
        // Subscriptions keep the card for automatic renewals (must match the server's PaymentIntent).
        setupFutureUsage: hasSubscription ? 'off_session' : null,
        appearance: APPEARANCE,
        fonts: FONTS,
      }}
    >
      <CheckoutSteps cardPayments />
    </Elements>
  );
}

/** Hands the Stripe objects to the form (they only exist inside <Elements>). */
function StripeBridge({ apiRef }: { apiRef: React.RefObject<StripeApi | null> }) {
  const stripe = useStripe();
  const elements = useElements();
  useEffect(() => {
    apiRef.current = stripe && elements ? { stripe, elements } : null;
  }, [stripe, elements, apiRef]);
  return null;
}

function CheckoutSteps({ cardPayments }: { cardPayments: boolean }) {
  const router = useRouter();
  const { lines, totals, clear } = useCart();
  const stripeApi = useRef<StripeApi | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    line1: '',
    suburb: '',
    state: '' as AustralianState | '',
    postcode: '',
    directions: '',
    gift: '',
    company: '',
    abn: '',
  });
  const [showGift, setShowGift] = useState(false);
  const [isBusiness, setIsBusiness] = useState(false);
  const [wantsInvoice, setWantsInvoice] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  /** Set once the order exists. A declined card is retried against the same order. */
  const [placed, setPlaced] = useState<Placed | null>(null);

  const t = totals(ZONE.id);
  const hasSubscription = lines.some((l) => l.purchase === 'subscription');
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  if (lines.length === 0 && !placed) {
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
    if (!isAustralianPhone(form.phone)) e.phone = 'Please enter an Australian number, e.g. 0412 345 678';
    if (form.line1.trim().length < 3) e.line1 = 'Please enter your street address';
    if (form.suburb.trim().length < 2) e.suburb = 'Please enter your suburb';
    if (!form.state) e.state = 'Please choose your state';
    if (!isAustralianPostcode(form.postcode)) e.postcode = 'Please enter a 4-digit postcode';
    if (isBusiness && form.company.trim().length < 2) e.company = 'Please enter your business name';
    if (isBusiness && form.abn.trim() && !isValidAbn(form.abn)) e.abn = 'An ABN is 11 digits – please check it';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildBody = (): CheckoutRequest => ({
    lines,
    customer: { fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() },
    delivery: {
      zone: ZONE.id,
      line1: form.line1.trim(),
      suburb: form.suburb.trim(),
      state: form.state as AustralianState,
      postcode: form.postcode.trim(),
      directions: form.directions.trim() || undefined,
    },
    payment: 'card',
    giftMessage: showGift && form.gift.trim() ? form.gift.trim() : undefined,
    business: isBusiness ? { companyName: form.company.trim(), abn: form.abn.replace(/\s/g, '') || undefined, invoice: wantsInvoice } : undefined,
  });

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError(null);
    if (!placed && !validate()) {
      document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSubmitting(true);
    const api = stripeApi.current;
    try {
      // 1. Check the card details before creating anything.
      if (cardPayments) {
        if (!api) throw new Error('The card form is still loading. Please try again in a moment.');
        const { error } = await api.elements.submit();
        if (error) {
          setServerError(error.message ?? 'Please check your card details.');
          setSubmitting(false);
          return;
        }
      }

      // 2. Create the order once (prices are worked out again on the server).
      let current = placed;
      if (!current) {
        const body = buildBody();
        const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.message ?? 'Something went wrong. Please try again.');
        current = { order: data as OrderConfirmation, body };
        setPlaced(current);
        remember(current, lines);
      }

      // 3. Pay. The order is marked paid on our side only when Stripe confirms it to our server.
      if (cardPayments && api && current.order.paymentClientSecret) {
        const { error, paymentIntent } = await api.stripe.confirmPayment({
          elements: api.elements,
          clientSecret: current.order.paymentClientSecret,
          confirmParams: {
            return_url: `${window.location.origin}/order/${current.order.orderNumber}`,
            payment_method_data: {
              billing_details: { name: current.body.customer.fullName, email: current.body.customer.email, phone: current.body.customer.phone },
            },
          },
          redirect: 'if_required',
        });
        if (error) {
          setServerError(
            error.type === 'card_error' || error.type === 'validation_error'
              ? `${error.message} Nothing was charged – try again or use another card.`
              : 'We couldn’t take the payment. Nothing was charged – please try again.',
          );
          setSubmitting(false);
          return;
        }
        if (paymentIntent?.status === 'succeeded') remember({ ...current, order: { ...current.order, status: 'paid' } }, lines);
      }

      clear();
      router.push(`/order/${current.order.orderNumber}`);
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
                {weight(variant.weightGrams)} · {GRIND_LABEL[line.grind]}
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
          <dt className="font-medium">Total (AUD)</dt>
          <dd className="tabular font-medium">{formatMoney(t.total)}</dd>
        </div>
      </dl>
      {t.freeDeliveryRemaining.amount > 0 && (
        <p className="mt-3 text-sm text-ink-3">Add {formatMoney(t.freeDeliveryRemaining)} more for free delivery.</p>
      )}
      {hasSubscription && (
        <p className="mt-4 rounded-[3px] bg-leaf-3/60 px-3.5 py-3 text-sm text-ink-2">
          Subscription bags renew automatically on the card you pay with today. We’ll remind you 3 days before each charge – skip, change or
          cancel any time.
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
            <strong className="font-medium text-ink">No account needed.</strong> Check out as a guest – we only ask for what we need to deliver
            your coffee.
          </span>
        </p>

        {/* Once the order exists, the details are fixed; only the card can change. */}
        <fieldset disabled={!!placed} className="space-y-12">
          <section className="space-y-5">
            <StepTitle n={1} title="Your details" />
            <Field label="Full name" error={errors.fullName}>
              <input className={INPUT} value={form.fullName} onChange={set('fullName')} autoComplete="name" data-error={!!errors.fullName} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Mobile" hint="For delivery updates" error={errors.phone}>
                <input
                  className={INPUT}
                  value={form.phone}
                  onChange={set('phone')}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="04xx xxx xxx"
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
                  <span className="block text-sm text-ink-3">Add your business name and ABN and get a tax invoice.</span>
                </span>
              </label>
              {isBusiness && (
                <div className="grid gap-5 border-t border-line px-4 pb-4 pt-4 sm:grid-cols-2">
                  <Field label="Business name" error={errors.company} className="sm:col-span-2">
                    <input className={INPUT} value={form.company} onChange={set('company')} autoComplete="organization" data-error={!!errors.company} />
                  </Field>
                  <Field label="ABN" hint="Optional · 11 digits" error={errors.abn}>
                    <input
                      className={INPUT}
                      value={form.abn}
                      onChange={set('abn')}
                      inputMode="numeric"
                      placeholder="e.g. 51 824 753 556"
                      data-error={!!errors.abn}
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
            <div className="flex items-start justify-between gap-4 rounded-[3px] border border-ink bg-white/60 px-4 py-3.5">
              <span>
                <span className="block font-medium">{ZONE.name}</span>
                <span className="mt-0.5 block text-sm text-ink-3">{ZONE.detail}</span>
                <span className="mt-2 block font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-leaf">{ZONE.eta}</span>
              </span>
              <span className="tabular shrink-0 text-sm">{t.deliveryFee.amount === 0 ? 'Free' : formatMoney(ZONE.fee)}</span>
            </div>

            <div className="grid gap-5 sm:grid-cols-6">
              <Field label="Street address" error={errors.line1} className="sm:col-span-6">
                <input
                  className={INPUT}
                  value={form.line1}
                  onChange={set('line1')}
                  autoComplete="address-line1"
                  placeholder="e.g. 12 Smith Street"
                  data-error={!!errors.line1}
                />
              </Field>
              <Field label="Suburb" error={errors.suburb} className="sm:col-span-3">
                <input className={INPUT} value={form.suburb} onChange={set('suburb')} autoComplete="address-level2" data-error={!!errors.suburb} />
              </Field>
              <Field label="State" error={errors.state} className="sm:col-span-2">
                <span className="relative block">
                  <select
                    className={cn(INPUT, 'appearance-none pr-9', !form.state && 'text-ink-3')}
                    value={form.state}
                    onChange={set('state')}
                    autoComplete="address-level1"
                    data-error={!!errors.state}
                  >
                    <option value="" disabled>
                      Choose
                    </option>
                    {STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <svg viewBox="0 0 16 16" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true">
                    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Field>
              <Field label="Postcode" error={errors.postcode} className="sm:col-span-1">
                <input
                  className={INPUT}
                  value={form.postcode}
                  onChange={set('postcode')}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={4}
                  data-error={!!errors.postcode}
                />
              </Field>
              <Field label="Delivery notes" hint="Optional" className="sm:col-span-6">
                <input className={INPUT} value={form.directions} onChange={set('directions')} placeholder="e.g. leave it at the back door" />
              </Field>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowGift((s) => !s)}
                className="text-sm font-medium underline underline-offset-4"
                aria-expanded={showGift}
              >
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
        </fieldset>

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StepTitle n={3} title="Payment" />
            <CardMarks />
          </div>
          {cardPayments ? (
            <>
              <StripeBridge apiRef={stripeApi} />
              <div className="rounded-[3px] border border-line-2 bg-white/60 p-4">
                <PaymentElement options={{ layout: 'tabs' }} />
              </div>
              <p className="flex items-start gap-2 text-sm text-ink-3">
                <IconCheck size={16} className="mt-0.5 shrink-0 text-leaf" />
                Paid securely through Stripe. We never see or store your card number.
              </p>
            </>
          ) : (
            <p className="rounded-[3px] border border-dashed border-line-2 px-4 py-3.5 text-sm text-ink-2">
              Card payment is switched off in this preview, so you can place a test order without paying.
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
            <span>{submitting ? 'Placing your order…' : cardPayments ? (placed ? 'Try again' : 'Pay now') : 'Place order'}</span>
            <span className="tabular">{formatMoney(placed?.order.total ?? t.total)}</span>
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
