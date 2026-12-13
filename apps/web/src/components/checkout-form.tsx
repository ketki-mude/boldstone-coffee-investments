'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { Stripe, StripeElements } from '@stripe/stripe-js';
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
  type CustomerMe,
  type OrderConfirmation,
} from '@boldstone/shared';
import { useCart } from '@/lib/cart';
import { STRIPE_APPEARANCE, STRIPE_FONTS, stripePromise as sharedStripePromise } from '@/lib/stripe-client';
import { cn, weight } from '@/lib/format';
import { CardMarks } from './card-marks';
import { GoogleSignIn, SignOutButton, isGoogleSignInOn } from './google-sign-in';
import { IconCheck } from './icons';
import { ProductBag } from './product-bag';
import { buttonClass } from './ui';

/* Card payments: see lib/stripe-client.ts. */
const stripePromise = sharedStripePromise;

const ZONE = deliveryZones[0];
const STATES = Object.keys(STATE_LABEL) as AustralianState[];

const APPEARANCE = STRIPE_APPEARANCE;
const FONTS = STRIPE_FONTS;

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

type Step = 1 | 2 | 3;

/**
 * One checkout step. Only the step in progress is open; finished steps fold into a short
 * summary with "Change"; later steps show just their title (like Shopify's and Apple's checkouts).
 */
function StepShell({
  n,
  title,
  state,
  summary,
  onChange,
  headerExtra,
  keepMounted = false,
  children,
}: {
  n: Step;
  title: string;
  state: 'open' | 'done' | 'upcoming';
  summary?: React.ReactNode;
  /** Re-open a finished step. Left out once the order exists. */
  onChange?: () => void;
  headerExtra?: React.ReactNode;
  /** Keep the content (the card form) alive while another step is open, so a typed card isn't lost. */
  keepMounted?: boolean;
  children: React.ReactNode;
}) {
  const open = state === 'open';
  const done = state === 'done';
  return (
    <section
      id={`checkout-step-${n}`}
      aria-labelledby={`checkout-step-${n}-title`}
      className={cn(
        'scroll-mt-28 rounded-[4px] border px-5 py-5 transition-colors sm:px-7 sm:py-6',
        open ? 'border-ink/30 bg-white/55' : 'border-line',
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id={`checkout-step-${n}-title`}
          tabIndex={-1}
          className={cn('flex items-center gap-3 font-display text-[1.375rem] leading-tight outline-none sm:text-2xl', state === 'upcoming' && 'text-ink-3')}
        >
          <span
            className={cn(
              'grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs',
              done ? 'bg-leaf text-paper' : open ? 'bg-ink text-paper' : 'border border-line-2 text-ink-3',
            )}
          >
            {done ? <IconCheck size={15} /> : n}
          </span>
          {title}
        </h2>
        {done && onChange ? (
          <button
            type="button"
            onClick={onChange}
            aria-label={`Change ${title.toLowerCase()}`}
            className="text-sm font-medium text-ink underline underline-offset-4 hover:text-leaf"
          >
            Change
          </button>
        ) : (
          open && headerExtra
        )}
      </div>
      {done && summary && <div className="mt-3 space-y-0.5 pl-10 text-[0.9375rem] text-ink-2">{summary}</div>}
      {(open || keepMounted) && <div className={open ? 'mt-6' : 'hidden'}>{children}</div>}
    </section>
  );
}

function detailsProblems(form: { fullName: string; email: string; phone: string; company: string; abn: string }, isBusiness: boolean) {
  const e: Record<string, string> = {};
  if (!form.fullName.trim()) e.fullName = 'Please enter your name';
  if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Please enter a valid email';
  if (!isAustralianPhone(form.phone)) e.phone = 'Please enter an Australian number, e.g. 0412 345 678';
  if (isBusiness && form.company.trim().length < 2) e.company = 'Please enter your business name';
  if (isBusiness && form.abn.trim() && !isValidAbn(form.abn)) e.abn = 'An ABN is 11 digits – please check it';
  return e;
}

function deliveryProblems(form: { line1: string; suburb: string; state: string; postcode: string }) {
  const e: Record<string, string> = {};
  if (form.line1.trim().length < 3) e.line1 = 'Please enter your street address';
  if (form.suburb.trim().length < 2) e.suburb = 'Please enter your suburb';
  if (!form.state) e.state = 'Please choose your state';
  if (!isAustralianPostcode(form.postcode)) e.postcode = 'Please enter a 4-digit postcode';
  return e;
}

const isEmpty = (e: Record<string, string>) => Object.keys(e).length === 0;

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

/**
 * customer: the signed-in customer (details filled in, order goes on their account).
 * accounts: sign-in is available (the API is connected); off on previews without the API.
 */
export function CheckoutForm({ customer = null, accounts = false }: { customer?: CustomerMe | null; accounts?: boolean }) {
  const { lines, totals } = useCart();
  const t = totals(ZONE.id);
  const hasSubscription = lines.some((l) => l.purchase === 'subscription');
  const account = { customer, accounts: accounts && isGoogleSignInOn() };
  // Signing in mid-checkout re-mounts the form so it fills in the account's details.
  const key = customer?.id ?? 'guest';

  if (!stripePromise || lines.length === 0 || t.total.amount <= 0) return <CheckoutSteps key={key} cardPayments={false} {...account} />;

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
      <CheckoutSteps key={key} cardPayments {...account} />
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

function CheckoutSteps({ cardPayments, customer, accounts }: { cardPayments: boolean; customer: CustomerMe | null; accounts: boolean }) {
  const router = useRouter();
  const { lines, totals, clear } = useCart();
  const stripeApi = useRef<StripeApi | null>(null);
  const [form, setForm] = useState({
    fullName: customer?.fullName ?? '',
    email: customer?.email ?? '',
    phone: customer?.phone ?? '',
    line1: customer?.address?.line1 ?? '',
    suburb: customer?.address?.suburb ?? '',
    state: (customer?.address?.state ?? '') as AustralianState | '',
    postcode: customer?.address?.postcode ?? '',
    directions: customer?.address?.directions ?? '',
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

  // Signed in with everything saved: skip straight to what's missing (like Amazon's checkout).
  const [step, setStep] = useState<Step>(() => {
    if (!customer || !isEmpty(detailsProblems(form, false))) return 1;
    return isEmpty(deliveryProblems(form)) ? 3 : 2;
  });
  const [reached, setReached] = useState<Step>(step);
  const goTo = (n: Step) => {
    setServerError(null);
    setStep(n);
    setReached((r) => (n > r ? n : r));
  };

  // Moving to another step: scroll only if its title is out of view (so the finished steps above stay
  // in sight when they can), and put the cursor in its first field.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const el = document.getElementById(`checkout-step-${step}`);
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 96 || top > window.innerHeight - 240) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const field = el.querySelector<HTMLElement>('input:not([type="checkbox"]):not([readonly]), select');
    (field ?? document.getElementById(`checkout-step-${step}-title`))?.focus({ preventScroll: true });
  }, [step]);

  const t = totals(ZONE.id);
  const hasSubscription = lines.some((l) => l.purchase === 'subscription');
  /** Subscriptions are managed from the account, so they need sign-in first. */
  const needsSignIn = accounts && hasSubscription && !customer;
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

  const showProblems = (n: Step, e: Record<string, string>) => {
    setErrors(e);
    requestAnimationFrame(() =>
      document.querySelector(`#checkout-step-${n} [data-error="true"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    );
  };

  const continueFrom = (n: 1 | 2) => {
    setServerError(null);
    if (n === 1 && needsSignIn) {
      setServerError('Please continue with Google first: subscriptions are managed from your account.');
      return;
    }
    const e = n === 1 ? detailsProblems(form, isBusiness) : deliveryProblems(form);
    if (!isEmpty(e)) return showProblems(n, e);
    setErrors({});
    goTo(n === 1 ? 2 : 3);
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

  const pay = async () => {
    setServerError(null);
    if (needsSignIn) return goTo(1);
    if (!placed) {
      // Saved details can be out of date: check both steps again before creating anything.
      const d = detailsProblems(form, isBusiness);
      if (!isEmpty(d)) {
        goTo(1);
        return showProblems(1, d);
      }
      const a = deliveryProblems(form);
      if (!isEmpty(a)) {
        goTo(2);
        return showProblems(2, a);
      }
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

  // Enter in a field does what the open step's button says.
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (step === 3) void pay();
    else continueFrom(step);
  };

  const stateOf = (n: Step) => (n === step ? 'open' : n < step ? 'done' : 'upcoming') as 'open' | 'done' | 'upcoming';
  /** Once the order exists only the card can change. */
  const change = (n: Step) => (placed ? undefined : () => goTo(n));

  const errorNote = serverError && (
    <p className="rounded-[3px] border border-cherry/40 bg-cherry-2/60 px-4 py-3 text-sm text-cherry" role="alert">
      {serverError}
    </p>
  );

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

  const deliveryFee = t.deliveryFee.amount === 0 ? 'Free' : formatMoney(ZONE.fee);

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

      <div className="space-y-4 lg:col-span-7">
        {/* 1. Your details */}
        <StepShell
          n={1}
          title="Your details"
          state={stateOf(1)}
          onChange={change(1)}
          summary={
            <>
              <p className="font-medium text-ink">{form.fullName}</p>
              <p>
                {form.email} · {form.phone}
              </p>
              {isBusiness && (
                <p>
                  {form.company}
                  {form.abn.trim() ? ` · ABN ${form.abn.trim()}` : ''}
                  {wantsInvoice ? ' · tax invoice by email' : ''}
                </p>
              )}
            </>
          }
        >
          <div className="space-y-5">
            {customer ? (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
                <IconCheck size={17} className="shrink-0 text-leaf" />
                <span>
                  Signed in as <strong className="font-medium text-ink">{customer.email}</strong>
                </span>
                {!placed && (
                  <SignOutButton to="/checkout" className="text-ink underline underline-offset-2">
                    Not you?
                  </SignOutButton>
                )}
              </p>
            ) : (
              accounts &&
              (needsSignIn ? (
                <div className="rounded-[3px] border border-leaf/40 bg-leaf-3/50 px-4 py-4">
                  <p className="font-medium text-ink">Sign in to start your subscription</p>
                  <p className="mt-1 text-sm text-ink-2">
                    Your subscription lives in your account, so you can skip, pause or cancel it yourself. One click with Google – no password.
                  </p>
                  <div className="mt-3">
                    <GoogleSignIn />
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line pb-5">
                  <p className="text-sm text-ink-2">
                    <strong className="block font-medium text-ink">Have an account?</strong>
                    Sign in to fill this in. Or carry on as a guest.
                  </p>
                  <div className="w-full sm:w-auto sm:min-w-[15rem]">
                    <GoogleSignIn />
                  </div>
                </div>
              ))
            )}

            {!needsSignIn && (
              <>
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
                  <Field label="Email" hint={customer ? 'From your account' : 'For your receipt'} error={errors.email}>
                    <input
                      className={INPUT}
                      value={form.email}
                      onChange={set('email')}
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      readOnly={Boolean(customer)}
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
              </>
            )}

            {step === 1 && errorNote}
            <button type="submit" disabled={needsSignIn} className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>
              {needsSignIn ? 'Sign in above to continue' : 'Continue to delivery'}
            </button>
          </div>
        </StepShell>

        {/* 2. Delivery */}
        <StepShell
          n={2}
          title="Delivery"
          state={stateOf(2)}
          onChange={change(2)}
          summary={
            <>
              <p className="text-ink">
                {form.line1}, {form.suburb} {form.state} {form.postcode}
              </p>
              <p>
                {ZONE.name} · {deliveryFee}
              </p>
              {form.directions.trim() && <p className="text-ink-3">Note: {form.directions.trim()}</p>}
              {showGift && form.gift.trim() && <p className="text-ink-3">Gift note added</p>}
            </>
          }
        >
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 rounded-[3px] border border-ink bg-white/60 px-4 py-3.5">
              <span>
                <span className="block font-medium">{ZONE.name}</span>
                <span className="mt-0.5 block text-sm text-ink-3">{ZONE.detail}</span>
                <span className="mt-2 block font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-leaf">{ZONE.eta}</span>
              </span>
              <span className="tabular shrink-0 text-sm">{deliveryFee}</span>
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

            {step === 2 && errorNote}
            <button type="submit" className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>
              Continue to payment
            </button>
          </div>
        </StepShell>

        {/* 3. Payment */}
        <StepShell n={3} title="Payment" state={stateOf(3)} headerExtra={<CardMarks />} keepMounted={reached === 3}>
          <div className="space-y-5">
            {cardPayments ? (
              <>
                <div className="rounded-[3px] border border-line-2 bg-white/60 p-4">
                  <PaymentElement options={{ layout: 'tabs', defaultValues: { billingDetails: { address: { country: 'AU' } } } }} />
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

            {step === 3 && errorNote}
            <div className="border-t border-line pt-5">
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
        </StepShell>
        {cardPayments && <StripeBridge apiRef={stripeApi} />}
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
