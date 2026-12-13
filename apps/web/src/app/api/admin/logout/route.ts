import { NextResponse } from 'next/server';
import { STAFF_COOKIE, apiFetch, sameOrigin, staffToken } from '@/lib/server-api';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ message: 'Not allowed.' }, { status: 403 });
  const token = await staffToken();
  if (token) await apiFetch('/admin/auth/logout', { method: 'POST', body: {}, token });
  const out = NextResponse.json({ ok: true });
  out.cookies.delete(STAFF_COOKIE);
  return out;
}
