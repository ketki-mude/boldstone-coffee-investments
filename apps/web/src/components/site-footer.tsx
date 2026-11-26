import Link from 'next/link';
import { company } from '@boldstone/shared';
import { showSampleBadges } from '@/lib/format';
import { NewsletterForm } from './newsletter-form';
import { Wordmark } from './wordmark';

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      { href: '/shop', label: 'All coffee' },
      { href: '/subscriptions', label: 'Subscriptions' },
      { href: '/shop?brew=espresso', label: 'For espresso' },
      { href: '/shop?brew=french-press', label: 'For French press' },
    ],
  },
  {
    title: 'For roasters',
    links: [
      { href: '/green-coffee', label: 'Green coffee lots' },
      { href: '/green-coffee#how-it-works', label: 'How buying works' },
      { href: '/green-coffee?status=available', label: 'Available now' },
      { href: '/origins', label: 'Farm data & EUDR' },
    ],
  },
  {
    title: 'Boldstone',
    links: [
      { href: '/about', label: 'Our story' },
      { href: '/origins', label: 'Origins' },
      { href: '/trace', label: 'Trace a bag' },
      { href: '/contact', label: 'Contact' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="grain overflow-hidden bg-forest text-paper">
      <div className="container-x grid gap-12 border-b border-paper/12 py-16 lg:grid-cols-[1.2fr_1fr] lg:py-20">
        <div>
          <p className="eyebrow text-paper/55">Field notes from Fort Portal</p>
          <p className="mt-4 max-w-lg font-display text-[1.9rem] leading-[1.12] sm:text-[2.3rem]">
            Harvest updates, new lots and brewing tips. Once a month, never more.
          </p>
          <div className="mt-8">
            <NewsletterForm />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="eyebrow text-paper/55">{col.title}</p>
              <ul className="mt-4 space-y-2.5 text-[0.9375rem]">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="text-paper/85 hover:text-paper">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="container-x grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="eyebrow text-paper/55">Visit</p>
          <p className="mt-3 text-paper/85">{company.office}</p>
        </div>
        <div>
          <p className="eyebrow text-paper/55">Call</p>
          <p className="mt-3 space-y-1 text-paper/85">
            {company.phones.map((p) => (
              <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="block hover:text-paper">
                {p}
              </a>
            ))}
          </p>
        </div>
        <div>
          <p className="eyebrow text-paper/55">Write</p>
          <a href={`mailto:${company.email}`} className="mt-3 block break-all text-paper/85 hover:text-paper">
            {company.email}
          </a>
        </div>
        <div>
          <p className="eyebrow text-paper/55">Chat</p>
          <a href={company.whatsapp} className="mt-3 inline-block text-paper/85 hover:text-paper">
            WhatsApp us →
          </a>
        </div>
      </div>

      <div className="container-x" aria-hidden="true">
        <Wordmark tone="inherit" className="pointer-events-none -mb-[0.18em] select-none text-[19vw] leading-[0.8] text-paper/[0.07] xl:text-[16rem]" />
      </div>

      <div className="border-t border-paper/12">
        <div className="container-x flex flex-col gap-3 py-6 text-xs text-paper/55 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {company.legalName}. All rights reserved.</p>
          {showSampleBadges && <p>Preview: coffees, lots and farm profiles marked “Sample” are placeholders.</p>}
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-paper">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-paper">
              Terms
            </Link>
            <Link href="/credits" className="hover:text-paper">
              Photo credits
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
