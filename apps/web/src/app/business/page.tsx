import type { Metadata } from 'next';
import Link from 'next/link';
import { company } from '@boldstone/shared';
import { IconArrowRight, IconCheck } from '@/components/icons';
import { cn, telHref } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Coffee for business',
  description:
    'Wholesale coffee for cafés, hotels and offices across Australia, and green coffee lots for roasters and importers, from Boldstone Coffee.',
};

const DOORS = [
  {
    href: '/wholesale',
    who: 'Cafés, hotels & offices',
    title: 'Roasted coffee, wholesale',
    points: ['Wholesale prices from 5 kg a month', 'Roasted every week in Melbourne, delivered across Australia', 'Pay by invoice'],
    cta: 'Apply for wholesale',
    dark: false,
  },
  {
    href: '/green-coffee',
    who: 'Roasters & importers',
    title: 'Green coffee, lot by lot',
    points: ['Robusta and Arabica lots with full specs', 'Request samples online', 'Farm GPS data for EU (EUDR) checks'],
    cta: 'See this season’s lots',
    dark: true,
  },
];

export default function BusinessPage() {
  const phone = company.phones[0];
  return (
    <section className="container-x pb-16 pt-10 lg:pb-24 lg:pt-16">
      <p className="eyebrow text-ink-3">For Business</p>
      <h1 className="mt-3 max-w-3xl text-[2.6rem] leading-[1] sm:text-[3.6rem]">Buying coffee for a business?</h1>
      <p className="mt-4 max-w-xl text-lg text-ink-2">There are two ways to buy from us in bulk. Pick the one that fits.</p>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {DOORS.map((d) => (
          <Link
            key={d.href}
            href={d.href}
            className={cn(
              'group flex flex-col justify-between gap-10 rounded-[3px] p-6 sm:p-8',
              d.dark ? 'grain bg-forest text-paper' : 'bg-paper-2',
            )}
          >
            <div>
              <p className={cn('eyebrow', d.dark ? 'text-paper/55' : 'text-ink-3')}>{d.who}</p>
              <h2 className="mt-3 text-[1.9rem] leading-tight sm:text-[2.2rem]">{d.title}</h2>
              <ul className="mt-5 space-y-2">
                {d.points.map((p) => (
                  <li key={p} className={cn('flex items-start gap-2.5', d.dark ? 'text-paper/80' : 'text-ink-2')}>
                    <IconCheck size={17} className={cn('mt-1 shrink-0', d.dark ? 'text-sun' : 'text-leaf')} />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <span
              className={cn(
                'inline-flex h-12 w-fit items-center gap-2 rounded-[3px] px-5 font-medium transition-colors',
                d.dark ? 'bg-paper text-ink group-hover:bg-white' : 'bg-ink text-paper group-hover:bg-forest-2',
              )}
            >
              {d.cta} <IconArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>

      <p className="mt-10 text-ink-2">
        Not sure which one you need? Call{' '}
        <a href={telHref(phone.number)} className="font-medium text-ink underline underline-offset-2">
          {phone.number}
        </a>{' '}
        or{' '}
        <Link href="/contact" className="font-medium text-ink underline underline-offset-2">
          send us a message
        </Link>
        .
      </p>
    </section>
  );
}
