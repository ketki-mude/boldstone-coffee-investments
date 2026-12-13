import { NextResponse } from 'next/server';
import type { SessionResult, StaffMe } from '@boldstone/shared';
import { STAFF_COOKIE, apiFetch, sameOrigin, sessionCookie } from '@/lib/server-api';

/** Staff sign-in with the username and password the owner gave them. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ message: 'Not allowed.' }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { username?: string; password?: string };
  if (!body.username || !body.password) return NextResponse.json({ message: 'Enter your username and password.' }, { status: 400 });
  const res = await apiFetch<SessionResult & { staff: StaffMe }>('/admin/auth/login', {
    method: 'POST',
    body: { username: body.username, password: body.password },
  });
  if (!res.ok) return NextResponse.json({ message: res.message }, { status: res.status });
  const out = NextResponse.json({ staff: res.data.staff });
  out.cookies.set(sessionCookie(STAFF_COOKIE, res.data.token, res.data.expiresAt));
  return out;
}
