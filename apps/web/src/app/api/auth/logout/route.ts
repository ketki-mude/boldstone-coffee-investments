import { NextResponse } from 'next/server';
import { CUSTOMER_COOKIE, SIGNED_IN_FLAG, apiFetch, customerToken, sameOrigin } from '@/lib/server-api';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ message: 'Not allowed.' }, { status: 403 });
  const token = await customerToken();
  if (token) await apiFetch('/auth/logout', { method: 'POST', body: {}, token });
  const out = NextResponse.json({ ok: true });
  out.cookies.delete(CUSTOMER_COOKIE);
  out.cookies.delete(SIGNED_IN_FLAG);
  return out;
}
