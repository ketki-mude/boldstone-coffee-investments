import 'server-only';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { CustomerMe, StaffMe } from '@boldstone/shared';

/**
 * Talking to the Boldstone API from the website's server (pages, server actions, route handlers).
 * The browser never sees the API's address or the session token: the token lives in an
 * httpOnly cookie and is sent on as "Authorization: Bearer …".
 */

export const API_URL = process.env.API_URL?.replace(/\/$/, '');
export const CUSTOMER_COOKIE = 'bs_session';
export const STAFF_COOKIE = 'bs_staff';
/**
 * Not secret: tells the shop header to show the customer's first name instead of "Sign in"
 * (readable by the browser, so shop pages stay static). Value: the first name, or "1" if we have none.
 */
export const SIGNED_IN_FLAG = 'bs_signed_in';

export function isApiConnected(): boolean {
  return Boolean(API_URL);
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T;
  /** Readable error for the person, when !ok. */
  message: string;
}

/** Nest returns validation problems as a list: turn them into one sentence. */
function messageOf(data: unknown, status: number): string {
  const m = (data as { message?: unknown })?.message;
  if (Array.isArray(m)) return m.join(' ');
  if (typeof m === 'string' && m) return m;
  if (status === 401) return 'Please sign in again.';
  if (status === 403) return "Your role can't do this. Ask the owner if you need it.";
  if (status >= 500) return 'Something went wrong on our side. Please try again.';
  return 'That didn’t work. Please check and try again.';
}

export async function apiFetch<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown; token?: string } = {},
): Promise<ApiResult<T>> {
  if (!API_URL) {
    return { ok: false, status: 503, data: undefined as T, message: 'This needs the Boldstone API and database, which aren’t connected here.' };
  }
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        ...(init.body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      cache: 'no-store',
    });
    const text = await res.text();
    const data = (text ? safeJson(text) : undefined) as T;
    return { ok: res.ok, status: res.status, data, message: res.ok ? '' : messageOf(data, res.status) };
  } catch {
    return { ok: false, status: 502, data: undefined as T, message: 'We couldn’t reach the order system. Please try again in a minute.' };
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/* ───────────── Staff (admin) ───────────── */

export async function staffToken(): Promise<string | undefined> {
  return (await cookies()).get(STAFF_COOKIE)?.value;
}

/** The signed-in staff member, or null. */
export async function getStaff(): Promise<StaffMe | null> {
  const token = await staffToken();
  if (!token) return null;
  const res = await apiFetch<StaffMe>('/admin/auth/me', { token });
  return res.ok ? res.data : null;
}

/** For admin pages: data or the right page (sign in, not found). */
export async function staffGet<T>(path: string): Promise<T> {
  const res = await apiFetch<T>(path, { token: await staffToken() });
  if (res.status === 401) redirect('/admin/login');
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(res.message);
  return res.data;
}

/** For admin server actions. */
export async function staffSend<T = unknown>(method: string, path: string, body: unknown = {}): Promise<ApiResult<T>> {
  return apiFetch<T>(path, { method, body, token: await staffToken() });
}

/* ───────────── Customers (accounts) ───────────── */

export async function customerToken(): Promise<string | undefined> {
  return (await cookies()).get(CUSTOMER_COOKIE)?.value;
}

/** The signed-in customer, or null. */
export async function getCustomer(): Promise<CustomerMe | null> {
  const token = await customerToken();
  if (!token) return null;
  const res = await apiFetch<CustomerMe>('/auth/me', { token });
  return res.ok ? res.data : null;
}

export async function customerGet<T>(path: string, back = '/account'): Promise<T> {
  const res = await apiFetch<T>(path, { token: await customerToken() });
  if (res.status === 401) redirect(`/account/sign-in?next=${encodeURIComponent(back)}`);
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(res.message);
  return res.data;
}

export async function customerSend<T = unknown>(method: string, path: string, body: unknown = {}): Promise<ApiResult<T>> {
  return apiFetch<T>(path, { method, body, token: await customerToken() });
}

/* ───────────── Cookies ───────────── */

export function sessionCookie(name: string, token: string, expiresAt: string) {
  return {
    name,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    // Staff cookie never rides along on links from other sites; the customer one can (so a link from an email opens signed in).
    sameSite: name === STAFF_COOKIE ? ('strict' as const) : ('lax' as const),
    path: '/',
    expires: new Date(expiresAt),
  };
}

/** First name for the header ("Ketki"), at most 24 characters. */
export function firstNameOf(fullName: string | undefined): string {
  return (fullName ?? '').trim().split(/\s+/)[0]?.slice(0, 24) ?? '';
}

/** expiresAt: the session's expiry. Without it (details changed later) it lasts as long as a customer session can. */
export function signedInFlagCookie(fullName: string | undefined, expiresAt?: string) {
  return {
    name: SIGNED_IN_FLAG,
    value: firstNameOf(fullName) || '1',
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    ...(expiresAt ? { expires: new Date(expiresAt) } : { maxAge: 60 * 60 * 24 * 30 }),
  };
}

/** Route handlers that set cookies only accept requests from our own pages. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
