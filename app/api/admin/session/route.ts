import { NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase/admin';
import { isAdminEmail } from '@/lib/admin/auth';
import { ADMIN_SESSION_COOKIE } from '@/lib/admin/constants';

const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

export async function POST(req: Request) {
  try {
    const adminAuth = getAdminAuth();
    const { idToken } = (await req.json()) as { idToken?: string };
    if (!idToken) {
      return NextResponse.json({ error: 'Missing idToken.' }, { status: 400 });
    }

    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email) {
      return NextResponse.json({ error: 'Email not found in token.' }, { status: 401 });
    }

    const allowed = await isAdminEmail(decoded.email);
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized admin.' }, { status: 403 });
    }

    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_MS,
    });

    const response = NextResponse.json({ success: true, email: decoded.email });
    response.cookies.set(ADMIN_SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_MS / 1000,
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create admin session.', details: String(error) },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
