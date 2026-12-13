import { NextResponse } from 'next/server';
import { apiFetch, isApiConnected } from '@/lib/server-api';

/** Footer newsletter form → stored in the API (exported to Mailchimp from the admin). */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const email = body.email?.trim() ?? '';
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ message: 'Enter a valid email address.' }, { status: 400 });
  // Preview without the API: accept, store nothing.
  if (!isApiConnected()) return NextResponse.json({ ok: true, preview: true });
  const res = await apiFetch('/newsletter', { method: 'POST', body: { email, source: 'footer' } });
  if (!res.ok) return NextResponse.json({ message: res.message }, { status: res.status });
  return NextResponse.json({ ok: true });
}
