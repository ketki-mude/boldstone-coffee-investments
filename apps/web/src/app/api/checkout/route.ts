import { NextResponse } from 'next/server';
import type { CheckoutRequest } from '@boldstone/shared';
import { CheckoutError, demoCheckout } from '@/lib/demo-orders';
import { customerToken } from '@/lib/server-api';

const API_URL = process.env.API_URL?.replace(/\/$/, '');

/** Browser → Next → Boldstone API. Keeps the API URL private and avoids CORS. */
export async function POST(req: Request) {
  let body: CheckoutRequest;
  try {
    body = (await req.json()) as CheckoutRequest;
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 });
  }

  if (API_URL) {
    try {
      // Signed-in customers: the order goes on their account (and subscriptions are allowed).
      const token = await customerToken();
      const res = await fetch(`${API_URL}/checkout`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      // NestJS returns validation errors as a list — flatten to one readable sentence.
      if (!res.ok && Array.isArray(data?.message)) data.message = data.message.join(' ');
      return NextResponse.json(data, { status: res.status });
    } catch {
      return NextResponse.json({ message: 'We couldn’t reach our order system. Please try again in a minute.' }, { status: 502 });
    }
  }

  try {
    return NextResponse.json(demoCheckout(body), { status: 201 });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ message: err.message }, { status: err.status });
    return NextResponse.json({ message: 'Something went wrong.' }, { status: 500 });
  }
}
