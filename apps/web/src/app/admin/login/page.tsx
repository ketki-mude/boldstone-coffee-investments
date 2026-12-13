import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getStaff, isApiConnected } from '@/lib/server-api';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Sign in' };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const back = next?.startsWith('/admin') ? next : '/admin';
  if (await getStaff()) redirect(back);
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="w-full max-w-sm">
        <p className="eyebrow text-leaf">Boldstone Coffee</p>
        <h1 className="mt-2 font-display text-[2.2rem] leading-tight">Back office</h1>
        {isApiConnected() ? (
          <>
            <p className="mt-2 text-ink-2">Sign in with the username and password the owner gave you.</p>
            <LoginForm next={back} />
          </>
        ) : (
          <p className="mt-4 rounded-[3px] border border-line-2 bg-paper-2 px-3 py-2.5 text-sm text-ink-2">
            The back office needs the API and database. It runs locally and on the Lightsail server, not on this preview.
          </p>
        )}
      </div>
    </main>
  );
}
