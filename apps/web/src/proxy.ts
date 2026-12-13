import { type NextRequest, NextResponse } from 'next/server';

/**
 * Quick gate: no session cookie → straight to the sign-in page. The API still checks every
 * request properly; this only saves a round trip and keeps the URL to come back to.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const next = encodeURIComponent(pathname + search);

  if (pathname.startsWith('/admin') && pathname !== '/admin/login' && !req.cookies.get('bs_staff')) {
    return NextResponse.redirect(new URL(`/admin/login?next=${next}`, req.url));
  }
  if (pathname.startsWith('/account') && pathname !== '/account/sign-in' && !req.cookies.get('bs_session')) {
    const out = NextResponse.redirect(new URL(`/account/sign-in?next=${next}`, req.url));
    // The session has ended: stop the header showing a name.
    if (req.cookies.get('bs_signed_in')) out.cookies.delete('bs_signed_in');
    return out;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/account/:path*'],
};
