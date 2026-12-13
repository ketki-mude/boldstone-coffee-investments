import type { Metadata } from 'next';
import { company } from '@boldstone/shared';
import { IconCheck } from '@/components/icons';
import { WholesaleForm } from '@/components/wholesale-form';
import { telHref } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Wholesale coffee for cafés, hotels and offices',
  description:
    'Apply for a Boldstone wholesale account: Ugandan coffee at wholesale prices from 5 kg a month, roasted every week in Melbourne and delivered across Australia.',
};

const POINTS = ['Wholesale prices from 5 kg a month', 'Roasted every week in Melbourne', 'Delivered across Australia', 'Pay by invoice'];

const STEPS = [
  { t: 'Apply', d: 'Takes two minutes. Free, no contract.' },
  { t: 'We call you', d: 'Within 2 working days, to agree your prices and a delivery day.' },
  { t: 'Order', d: 'By phone, email or online – whatever suits you.' },
];

export default function WholesalePage() {
  const phone = company.phones[0];
  return (
    <section className="container-x grid gap-10 pb-16 pt-10 lg:grid-cols-12 lg:gap-16 lg:pb-24 lg:pt-16">
      <div className="lg:col-span-5">
        <p className="eyebrow text-ink-3">Wholesale · Cafés, hotels &amp; offices</p>
        <h1 className="mt-3 text-[2.5rem] leading-[1] sm:text-[3.4rem]">Coffee for your café, hotel or office.</h1>
        <p className="mt-4 text-lg text-ink-2">Freshly roasted Ugandan coffee at wholesale prices.</p>

        <ul className="mt-6 space-y-2">
          {POINTS.map((p) => (
            <li key={p} className="flex items-start gap-2.5 text-ink-2">
              <IconCheck size={17} className="mt-1 shrink-0 text-leaf" /> {p}
            </li>
          ))}
        </ul>

        <ol className="mt-10 space-y-5 border-t border-line pt-8">
          {STEPS.map((s, i) => (
            <li key={s.t} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="grid size-7 place-items-center rounded-full bg-ink font-mono text-xs text-paper">{i + 1}</span>
              <span>
                <span className="block font-medium">{s.t}</span>
                <span className="text-[0.9375rem] text-ink-2">{s.d}</span>
              </span>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-sm text-ink-3">
          Rather talk now? Call{' '}
          <a href={telHref(phone.number)} className="font-medium text-ink underline underline-offset-2">
            {phone.number}
          </a>
          .
        </p>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-[3px] border border-line bg-paper-2/50 p-5 sm:p-8">
          <h2 className="text-[1.6rem] leading-tight">Apply for a wholesale account</h2>
          <p className="mb-6 mt-1 text-sm text-ink-3">All fields are needed unless marked optional.</p>
          <WholesaleForm />
        </div>
      </div>
    </section>
  );
}
