import { NextResponse } from 'next/server';
import type { InquiryRequest } from '@boldstone/shared';
import { CheckoutError, demoInquiry } from '@/lib/demo-orders';

const API_URL = process.env.API_URL?.replace(/\/$/, '');

export async function POST(req: Request) {
  let body: InquiryRequest;
  try {
    body = (await req.json()) as InquiryRequest;
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 });
  }

  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/inquiries`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      // NestJS returns validation errors as a list — flatten to one readable sentence.
      if (!res.ok && Array.isArray(data?.message)) data.message = data.message.join(' ');
      return NextResponse.json(data, { status: res.status });
    } catch {
      return NextResponse.json({ message: 'We couldn’t send your request. Please email us instead.' }, { status: 502 });
    }
  }

  try {
    return NextResponse.json(demoInquiry(body), { status: 201 });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ message: err.message }, { status: err.status });
    return NextResponse.json({ message: 'Something went wrong.' }, { status: 500 });
  }
}
