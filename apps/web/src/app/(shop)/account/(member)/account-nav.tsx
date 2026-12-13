'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ACCOUNT_LINKS } from '@/components/account-menu';
import { SignOutButton } from '@/components/google-sign-in';
import { cn } from '@/lib/format';

/** Side menu on laptops; a row you can swipe on phones. */
export function AccountNav() {
  const pathname = usePathname();
  const item = 'block whitespace-nowrap rounded-[3px] px-3.5 py-2.5 text-[0.9375rem] transition-colors';
  return (
    <nav aria-label="Account" className="mt-5 overflow-x-auto lg:mt-8 lg:overflow-visible">
      <ul className="flex gap-1 lg:flex-col lg:gap-0.5">
        {ACCOUNT_LINKS.map((l) => {
          const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={cn(item, active ? 'bg-ink/[0.07] font-medium text-ink' : 'text-ink-2 hover:bg-ink/5 hover:text-ink')}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
        <li className="lg:mt-3 lg:border-t lg:border-line lg:pt-3">
          <SignOutButton className={cn(item, 'w-full text-left text-ink-3 hover:bg-ink/5 hover:text-ink')} />
        </li>
      </ul>
    </nav>
  );
}
