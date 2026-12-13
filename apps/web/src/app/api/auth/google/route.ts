import { NextResponse } from 'next/server';
import type { CustomerMe, SessionResult } from '@boldstone/shared';
import { CUSTOMER_COOKIE, apiFetch, sameOrigin, sessionCookie, signedInFlagCookie } from '@/lib/server-api';

/** "Continue with Google": the browser sends Google's ID token; the API checks it and opens a session. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ message: 'Not allowed.' }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { credential?: string };
  if (!body.credential) return NextResponse.json({ message: 'Google sign-in didn’t finish. Please try again.' }, { status: 400 });
  const res = await apiFetch<SessionResult & { customer: CustomerMe }>('/auth/google', { method: 'POST', body: { credential: body.credential } });
  if (!res.ok) return NextResponse.json({ message: res.message }, { status: res.status });
  const out = NextResponse.json({ customer: res.data.customer });
  out.cookies.set(sessionCookie(CUSTOMER_COOKIE, res.data.token, res.data.expiresAt));
  out.cookies.set(signedInFlagCookie(res.data.customer.fullName, res.data.expiresAt));
  return out;
}
