'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { announceAccountChange } from '@/lib/account-flag';

/*
 * "Continue with Google". Google's own button opens a small Google window; the customer picks
 * their account and comes back to the same page, signed in. Google hands the browser a signed
 * ID token, our server checks it with Google in the background and sets a session cookie.
 * We never see a Google password.
 */

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

interface GoogleId {
  initialize(config: Record<string, unknown>): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleId } };
  }
}

let scriptPromise: Promise<void> | null = null;
function loadGoogle(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('Google sign-in could not load'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export function isGoogleSignInOn(): boolean {
  return Boolean(CLIENT_ID);
}

export function GoogleSignIn({
  next,
  text = 'continue_with',
  onSignedIn,
}: {
  /** Where to go after signing in. Without it the page just refreshes. */
  next?: string;
  text?: 'continue_with' | 'signin_with';
  onSignedIn?: () => void;
}) {
  const router = useRouter();
  const holder = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID || !holder.current) return;
    let cancelled = false;
    loadGoogle()
      .then(() => {
        const id = window.google?.accounts?.id;
        if (cancelled || !id || !holder.current) return;
        id.initialize({
          client_id: CLIENT_ID,
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: async ({ credential }: { credential?: string }) => {
            if (!credential) return;
            setBusy(true);
            setError('');
            const res = await fetch('/api/auth/google', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ credential }),
            }).catch(() => null);
            if (res?.ok) {
              announceAccountChange();
              onSignedIn?.();
              if (next) router.replace(next);
              router.refresh();
              return;
            }
            setBusy(false);
            setError(((await res?.json().catch(() => null)) as { message?: string } | null)?.message ?? 'Google sign-in didn’t work. Please try again.');
          },
        });
        id.renderButton(holder.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text,
          shape: 'rectangular',
          logo_alignment: 'left',
          width: Math.min(Math.max(holder.current.offsetWidth, 220), 400),
        });
      })
      .catch(() => setError('Google sign-in could not load. Check your connection, or continue as a guest.'));
    return () => {
      cancelled = true;
    };
  }, [next, onSignedIn, router, text]);

  if (!CLIENT_ID) {
    return <p className="text-sm text-ink-3">Google sign-in isn’t set up yet.</p>;
  }
  return (
    <div className="w-full max-w-[400px]">
      <div ref={holder} className="min-h-[44px]" aria-busy={busy} />
      {busy && <p className="mt-2 text-sm text-ink-3">Signing you in…</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-cherry">
          {error}
        </p>
      )}
    </div>
  );
}

/** Sign out of the shop (not Google). */
export function SignOutButton({ className, children = 'Sign out', to = '/' }: { className?: string; children?: React.ReactNode; to?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className={className}
      onClick={async () => {
        setBusy(true);
        await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
        announceAccountChange();
        router.replace(to);
        router.refresh();
      }}
    >
      {children}
    </button>
  );
}
