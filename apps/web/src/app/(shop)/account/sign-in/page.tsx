import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { GoogleSignIn } from '@/components/google-sign-in';
import { IconCheck } from '@/components/icons';
import { getCustomer, isApiConnected } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const back = next?.startsWith('/') && !next.startsWith('//') ? next : '/account';
  if (await getCustomer()) redirect(back);

  return (
    <section className="container-x grid min-h-[60vh] items-center py-16">
      <div className="mx-auto w-full max-w-md">
        <p className="eyebrow text-leaf">Your account</p>
        <h1 className="mt-3 text-[2.4rem] leading-none sm:text-[3rem]">Sign in</h1>
        {isApiConnected() ? (
          <>
            <p className="mt-4 text-ink-2">One click with your Google account. No password to remember.</p>
            <div className="mt-7">
              <GoogleSignIn next={back} />
            </div>
            <ul className="mt-8 space-y-2.5 text-[0.9375rem] text-ink-2">
              {[
                'See your orders and track deliveries',
                'Skip, pause or change your subscription',
                'Your details filled in at checkout',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <IconCheck size={17} className="mt-0.5 shrink-0 text-leaf" />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-8 text-sm text-ink-3">
              Ordered as a guest before? Sign in with the same email and those orders show up in your account. Don’t use Google?{' '}
              <Link href="/contact" className="underline">
                Contact us
              </Link>{' '}
              about an order.
            </p>
          </>
        ) : (
          <p className="mt-4 text-ink-2">Accounts aren’t available in this preview.</p>
        )}
      </div>
    </section>
  );
}
