'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { company } from '@boldstone/shared';
import { useCart } from '@/lib/cart';
import { cn } from '@/lib/format';
import { IconBag, IconClose, IconMenu, IconScan } from './icons';
import { Wordmark } from './wordmark';

export const NAV = [
  { href: '/shop', label: 'Shop coffee' },
  { href: '/subscriptions', label: 'Subscriptions' },
  { href: '/green-coffee', label: 'Green coffee' },
  { href: '/origins', label: 'Origins' },
  { href: '/about', label: 'Our story' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { count, open } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <div className="bg-forest text-paper/85">
        <div className="container-x flex h-9 items-center justify-between gap-4 font-mono text-[0.6875rem] uppercase tracking-[0.12em]">
          <p className="truncate">Roasted in Fort Portal · Delivered across Uganda</p>
          <div className="hidden items-center gap-6 md:flex">
            <span>Free delivery over UGX 150k</span>
            <Link href="/green-coffee" className="text-sun hover:text-paper">
              Roasters: see this season’s lots →
            </Link>
          </div>
        </div>
      </div>

      <header
        className={cn(
          'sticky top-0 z-40 border-b bg-paper/92 backdrop-blur-md transition-[border-color,box-shadow] duration-300 supports-[backdrop-filter]:bg-paper/80',
          scrolled ? 'border-line shadow-[0_1px_0_rgba(20,26,23,0.03)]' : 'border-transparent',
        )}
      >
        <div className="container-x flex h-16 items-center justify-between gap-6 lg:h-[4.5rem]">
          <Link href="/" className="shrink-0" aria-label="Boldstone — home">
            <Wordmark className="text-[1.6rem] lg:text-[1.75rem]" />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'relative rounded-[3px] px-3.5 py-2 text-[0.9375rem] transition-colors',
                      isActive(item.href) ? 'text-ink' : 'text-ink-2 hover:text-ink',
                    )}
                  >
                    {item.label}
                    {isActive(item.href) && <span className="absolute inset-x-3.5 -bottom-px h-px bg-ink" />}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/trace"
              className="hidden items-center gap-2 rounded-[3px] px-3 py-2 text-[0.9375rem] text-ink-2 hover:text-ink sm:inline-flex"
            >
              <IconScan size={19} />
              <span className="hidden xl:inline">Trace a bag</span>
            </Link>
            <button
              type="button"
              onClick={open}
              className="relative inline-flex h-11 items-center gap-2 rounded-[3px] px-3 text-[0.9375rem] text-ink hover:bg-ink/5"
              aria-label={`Open bag, ${count} item${count === 1 ? '' : 's'}`}
            >
              <IconBag size={21} />
              <span className="hidden sm:inline">Bag</span>
              <span
                className={cn(
                  'tabular grid min-w-5 place-items-center rounded-full px-1 font-mono text-[0.6875rem] leading-5 transition-colors',
                  count > 0 ? 'bg-cherry text-paper' : 'bg-ink/8 text-ink-3',
                )}
              >
                {count}
              </span>
            </button>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-[3px] hover:bg-ink/5 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <IconMenu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        className={cn(
          'fixed inset-0 z-50 bg-paper transition-[opacity,visibility] duration-300 lg:hidden',
          menuOpen ? 'visible opacity-100' : 'invisible opacity-0',
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <div className="container-x flex h-16 items-center justify-between border-b border-line">
          <Wordmark className="text-[1.6rem]" />
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-[3px] hover:bg-ink/5"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <IconClose size={22} />
          </button>
        </div>
        <nav aria-label="Mobile" className="container-x flex h-[calc(100dvh-4rem)] flex-col justify-between overflow-y-auto pb-8 pt-6">
          <ul className="divide-y divide-line border-b border-line">
            {[...NAV, { href: '/trace', label: 'Trace a bag' }].map((item, i) => (
              <li
                key={item.href}
                className={cn('transition-[opacity,transform] duration-500', menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0')}
                style={{ transitionDelay: menuOpen ? `${80 + i * 40}ms` : '0ms' }}
              >
                <Link href={item.href} className="flex items-baseline justify-between py-4">
                  <span className="font-display text-[2rem] leading-none">{item.label}</span>
                  <span className="font-mono text-xs text-ink-3">0{i + 1}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 space-y-2 text-sm text-ink-2">
            <p className="eyebrow text-ink-3">Talk to us</p>
            <p>{company.phones[0]}</p>
            <p>{company.email}</p>
            <a href={company.whatsapp} className="inline-block font-medium text-leaf underline">
              Message us on WhatsApp
            </a>
          </div>
        </nav>
      </div>
    </>
  );
}
