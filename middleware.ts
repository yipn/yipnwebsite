import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE } from '@/lib/admin/constants';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = Boolean(req.cookies.get(ADMIN_SESSION_COOKIE)?.value);

  const isAdminRoute = pathname.startsWith('/admin');
  const isAdminLogin = pathname === '/admin' || pathname === '/admin/';

  if (isAdminRoute && !isAdminLogin && !hasSession) {
    return NextResponse.redirect(new URL('/admin', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
