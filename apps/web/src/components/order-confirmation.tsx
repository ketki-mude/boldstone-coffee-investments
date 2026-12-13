'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  FREQUENCY_LABEL,
  PAYMENT_LABEL,
  deliveryZones,
  formatMoney,
  type CartLine,
  type BusinessPurchase,
  type DeliveryZoneId,
  type OrderConfirmation as Order,
} from '@boldstone/shared';
import { useCart } from '@/lib/cart';
import { cn, isoDate } from '@/lib/format';
import { IconCheck, IconChat } from './icons';
import { buttonClass } from './ui';

interface Stored {
  order: Order;
  lines: CartLine[];
  customer: { fullName: string; email: string; phone: string };
  zone: DeliveryZoneId;
  business?: BusinessPurchase;
}

const STAGES = [
  { id: 'awaiting-payment', label: 'Order placed' },
  { id: 'paid', label: 'Paid' },
  { id: 'out-for-delivery', label: 'On its way' },
  { id: 'delivered', label: 'Delivered' },
] as const;

/** Older in-between steps (roasting, packed) count as paid. */
const stageIndex = (status: string) => {
  const s = status === 'roasting' || status === 'packed' ? 'paid' : status;
  return Math.max(0, STAGES.findIndex((x) => x.id === s));
};

export function OrderConfirmation({ orderNumber }: { orderNumber: string }) {
  const { clear } = useCart();
  const [data, setData] = useState<Stored | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [paymentFailed, setPaymentFailed] = useState(false);

  useEffect(() => {
    // After a bank's 3-D Secure page, Stripe sends the customer back here with the outcome.
    const redirect = new URLSearchParams(window.location.search).get('redirect_status');
    try {
      const raw = sessionStorage.getItem('boldstone.lastOrder');
      if (raw) {
        const parsed = JSON.parse(raw) as Stored;
        if (parsed.order?.orderNumber === orderNumber) {
          if (redirect === 'succeeded') parsed.order.status = 'paid';
          setData(parsed);
        }
      }
    } catch {
      /* ignore */
    }
    if (redirect === 'succeeded') clear();
    if (redirect === 'failed') setPaymentFailed(true);
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNumber]);

  const order = data?.order;
  const firstName = data?.customer.fullName.split(' ')[0];
  const zone = deliveryZones.find((z) => z.id === data?.zone);
  const current = order ? stageIndex(order.status) : 0;

  if (paymentFailed) {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow text-ink-3">Order {orderNumber}</p>
        <h1 className="mt-3 text-[2.6rem] leading-[1.02] sm:text-[3.4rem]">Your payment didn’t go through.</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
          Nothing was charged and your bag is still saved. Please try again, or use another card.
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href="/checkout" className={buttonClass('primary', 'lg')}>
            Back to checkout
          </Link>
          <Link href="/contact" className={buttonClass('secondary', 'lg')}>
            <IconChat size={18} /> Contact us
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="grid size-14 place-items-center rounded-full bg-leaf text-paper">
        <IconCheck size={28} />
      </div>
      <p className="eyebrow mt-8 text-ink-3">Order {orderNumber}</p>
      <h1 className="mt-3 text-[2.6rem] leading-[1.02] sm:text-[3.4rem]">
        {loaded && firstName ? `Thank you, ${firstName}.` : 'Thank you.'}
        <br />
        <span className="text-ink-3">Your order is in.</span>
      </h1>

      {order && (
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
          {order.status === 'paid'
            ? `Payment received – thank you. We’ll email you when your coffee is on its way.`
            : order.nextStep}
        </p>
      )}

      {/* Progress */}
      <ol className="mt-12 grid grid-cols-4 gap-1.5" aria-label="Order progress">
        {STAGES.map((s, i) => (
          <li key={s.id} className="flex flex-col gap-2">
            <span className={cn('h-1 rounded-full', i <= current ? 'bg-leaf' : 'bg-ink/10')} />
            <span className={cn('hidden font-mono text-[0.625rem] uppercase tracking-[0.08em] sm:block', i <= current ? 'text-ink' : 'text-ink-3')}>
              {s.label}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-ink-3 sm:hidden">
        Step {current + 1} of {STAGES.length} · {STAGES[current]?.label}
      </p>

      {order && (
        <div className="mt-12 grid gap-8 rounded-[3px] border border-line bg-paper-2/50 p-6 sm:grid-cols-2 sm:p-8">
          <dl className="space-y-4">
            <div>
              <dt className="eyebrow text-ink-3">Payment</dt>
              <dd className="mt-1">{PAYMENT_LABEL[order.payment]}</dd>
            </div>
            {zone && (
              <div>
                <dt className="eyebrow text-ink-3">Delivery</dt>
                <dd className="mt-1">
                  {zone.name} · {zone.eta.toLowerCase()}
                </dd>
              </div>
            )}
            {order.subscription && (
              <div>
                <dt className="eyebrow text-ink-3">Subscription</dt>
                <dd className="mt-1">
                  {FREQUENCY_LABEL[order.subscription.frequency]} · next charge {isoDate(order.subscription.nextChargeOn)}
                </dd>
              </div>
            )}
          </dl>
          <dl className="space-y-2 text-[0.9375rem]">
            <div className="flex justify-between text-ink-2">
              <dt>Subtotal</dt>
              <dd className="tabular">{formatMoney(order.subtotal)}</dd>
            </div>
            {order.discount.amount > 0 && (
              <div className="flex justify-between text-leaf">
                <dt>Subscription savings</dt>
                <dd className="tabular">−{formatMoney(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-ink-2">
              <dt>Delivery</dt>
              <dd className="tabular">{order.deliveryFee.amount === 0 ? 'Free' : formatMoney(order.deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-lg font-medium">
              <dt>Total</dt>
              <dd className="tabular">{formatMoney(order.total)}</dd>
            </div>
          </dl>
        </div>
      )}

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href="/shop" className={buttonClass('primary', 'lg')}>
          Back to the shop
        </Link>
        <Link href="/contact" className={buttonClass('secondary', 'lg')}>
          <IconChat size={18} /> Questions? Contact us
        </Link>
      </div>
      {data?.customer.email && (
        <p className="mt-6 text-sm text-ink-3">
          {data.business?.invoice
            ? `A tax invoice for ${data.business.companyName} is on its way to ${data.customer.email}.`
            : `A receipt is on its way to ${data.customer.email}.`}
        </p>
      )}
    </div>
  );
}
