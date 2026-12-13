'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { FormMessage } from '@/components/admin/action-form';
import { buttonClass } from '@/components/ui';
import type { ActionResult } from '@/lib/action-result';
import { STRIPE_APPEARANCE, STRIPE_FONTS, stripePromise } from '@/lib/stripe-client';
import { finishCardUpdate, startCardUpdate } from '../../actions';

/** "Update card": Stripe's card form saves the card; we put it on every subscription and retry any missed payment. */
export function CardUpdate() {
  const router = useRouter();
  const [secret, setSecret] = useState<string | null>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [busy, setBusy] = useState(false);
  const finished = useRef(false);

  // Coming back from the bank's check (3-D Secure): finish saving the card once.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const setupIntent = params.get('setup_intent');
    if (!setupIntent || finished.current) return;
    finished.current = true;
    if (params.get('redirect_status') !== 'succeeded') {
      setResult({ ok: false, message: 'The card wasn’t saved. Please try again.' });
      router.replace('/account/subscriptions');
      return;
    }
    setBusy(true);
    void finishCardUpdate(setupIntent).then((r) => {
      setBusy(false);
      setResult(r);
      router.replace('/account/subscriptions');
    });
  }, [router]);

  if (!stripePromise) return <p className="mt-3 text-sm text-ink-3">Card changes aren’t available in this preview.</p>;

  if (!secret) {
    return (
      <div className="mt-4">
        <button
          type="button"
          disabled={busy}
          className={buttonClass('secondary', 'sm')}
          onClick={async () => {
            setBusy(true);
            setResult(null);
            const res = await startCardUpdate();
            setBusy(false);
            if (res.ok && res.data) setSecret(res.data.clientSecret);
            else setResult(res);
          }}
        >
          {busy ? 'Opening…' : 'Update card'}
        </button>
        {result && <FormMessage ok={result.ok}>{result.message}</FormMessage>}
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret: secret, appearance: STRIPE_APPEARANCE, fonts: STRIPE_FONTS }}>
      <CardForm
        onDone={(r) => {
          setResult(r);
          if (r.ok) setSecret(null);
        }}
        onCancel={() => setSecret(null)}
      />
      {result && <FormMessage ok={result.ok}>{result.message}</FormMessage>}
    </Elements>
  );
}

function CardForm({ onDone, onCancel }: { onDone: (r: ActionResult) => void; onCancel: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!stripe || !elements) return;
        setBusy(true);
        const { error, setupIntent } = await stripe.confirmSetup({
          elements,
          confirmParams: { return_url: `${window.location.origin}/account/subscriptions` },
          redirect: 'if_required',
        });
        if (error || !setupIntent) {
          setBusy(false);
          onDone({ ok: false, message: error?.message ?? 'The card wasn’t saved. Please try again.' });
          return;
        }
        const res = await finishCardUpdate(setupIntent.id);
        setBusy(false);
        onDone(res);
      }}
    >
      <div className="rounded-[3px] border border-line-2 bg-white/60 p-4">
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={busy || !stripe} className={buttonClass('primary', 'sm')}>
          {busy ? 'Saving…' : 'Save card'}
        </button>
        <button type="button" className={buttonClass('ghost', 'sm')} onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
