import type { Metadata } from 'next';
import Link from 'next/link';
import { formatMoney, percentOf } from '@boldstone/shared';
import { BillingCalendar } from '@/components/billing-calendar';
import { ProductBag } from '@/components/product-bag';
import { getProducts } from '@/lib/data';
import { tasteLine } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Coffee subscriptions',
  description:
    'Ugandan coffee, roasted in Melbourne and delivered across Australia every month. 10% off every bag, skip or pause any time.',
};

const FAQ = [
  {
    q: 'When am I charged?',
    a: 'Your first bag is paid at checkout and ships right away. After that we charge 2 days before the end of each month, and your coffee is roasted and sent at the start of the next month. Every-2-weeks plans are charged every 14 days.',
  },
  {
    q: 'How do I pay for a subscription?',
    a: 'You pay for the first bag at checkout with Visa, Mastercard, Amex, Apple Pay or Google Pay, and we keep that card safely with our payment provider, Stripe. Each charge date it is charged automatically. We never see or store your card number.',
  },
  {
    q: 'What if I’m away, or still have coffee?',
    a: 'You’ll get a reminder 3 days before every charge, by email. Sign in to your account (one click with Google) to skip a delivery, change the date, your coffee or grind, or pause — no calls needed.',
  },
  {
    q: 'What if a payment doesn’t go through?',
    a: 'We email you straight away with a link to update your card. As soon as you add a new card we charge it and send your coffee. We never ship coffee you haven’t paid for, and we never charge you twice.',
  },
  {
    q: 'Can I cancel?',
    a: 'Yes, any time, with no fee. Cancel before the charge date and you won’t be charged for the next month.',
  },
  {
    q: 'Can I give a subscription as a gift?',
    a: 'Gift subscriptions of 3 or 6 months are coming soon. For now, add a gift note at checkout and we’ll handwrite it on a card in the box.',
  },
];

export default async function SubscriptionsPage() {
  const products = await getProducts();

  return (
    <>
      <section className="grain bg-forest text-paper">
        <div className="container-x grid items-center gap-12 pb-16 pt-12 lg:grid-cols-2 lg:gap-20 lg:pb-24 lg:pt-20">
          <div>
            <p className="eyebrow text-paper/55">Subscriptions · 10% off every bag</p>
            <h1 className="mt-4 text-[2.8rem] leading-[0.98] sm:text-[4rem] lg:text-[4.4rem]">
              Fresh coffee on the first of every month.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-paper/75">
              Pick a coffee, a grind and a bag size. We charge 2 days before the month ends, roast that week and deliver at the start
              of the next month – anywhere in Australia.
            </p>
            <a href="#choose" className="mt-8 inline-flex h-[3.25rem] items-center rounded-[3px] bg-paper px-6 font-medium text-ink hover:bg-white">
              Choose your coffee
            </a>
          </div>
          <BillingCalendar />
        </div>
      </section>

      <section id="choose" className="scroll-mt-24 py-20 lg:py-24">
        <div className="container-x">
          <p className="eyebrow text-ink-3">Step 1</p>
          <h2 className="mt-3 text-[2.2rem] sm:text-[2.8rem]">Choose the coffee you’ll get each month</h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => {
              const v = p.variants.find((x) => x.weightGrams === 250) ?? p.variants[0];
              const sub = { ...v.price, amount: v.price.amount - percentOf(v.price, p.subscriptionDiscountPct).amount };
              return (
                <Link
                  key={p.slug}
                  href={`/shop/${p.slug}?purchase=subscription`}
                  className="group flex flex-col rounded-[3px] border border-line-2 bg-paper p-5 transition-colors hover:border-ink"
                >
                  <div className="flex h-48 items-end justify-center rounded-[2px] bg-paper-2">
                    <ProductBag product={p} className="w-28 translate-y-2 transition-transform group-hover:-translate-y-0" idSuffix="-sub" />
                  </div>
                  <p className="mt-4 font-display text-xl">{p.name}</p>
                  <p className="mt-1 text-sm text-ink-2">{tasteLine(p)}</p>
                  <p className="mt-4 flex items-baseline gap-2 border-t border-line pt-3">
                    <span className="tabular font-medium">{formatMoney(sub)}</span>
                    <span className="tabular text-sm text-ink-3 line-through">{formatMoney(v.price)}</span>
                    <span className="text-sm text-ink-3">/ 250 g</span>
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-paper-2/50 py-20 lg:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow text-ink-3">Questions</p>
            <h2 className="mt-3 text-[2.2rem] leading-[1.05]">How subscriptions work</h2>
          </div>
          <div className="divide-y divide-line border-y border-line lg:col-span-8">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-medium">
                  {f.q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-2 text-ink-2 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
