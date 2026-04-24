import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import { ADMIN_SESSION_COOKIE } from '@/lib/admin/constants';

function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL ?? '';
  return raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export async function isAdminEmail(email: string): Promise<boolean> {
  const normalized = email.toLowerCase();
  const allowlist = getAllowedAdminEmails();
  if (allowlist.includes(normalized)) return true;
  const adminDb = getAdminDb();

  // Optional Firestore fallback for multi-admin support.
  const doc = await adminDb.collection('admins').doc(normalized).get();
  if (doc.exists) return true;

  const query = await adminDb
    .collection('admins')
    .where('email', '==', normalized)
    .limit(1)
    .get();
  return !query.empty;
}

export async function getAdminFromRequest(req: NextRequest) {
  const session = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!session) return null;
  const adminAuth = getAdminAuth();

  try {
    const decoded = await adminAuth.verifySessionCookie(session, true);
    if (!decoded.email) return null;
    const admin = await isAdminEmail(decoded.email);
    if (!admin) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function getAdminFromCookies() {
  const store = await cookies();
  const session = store.get(ADMIN_SESSION_COOKIE)?.value;
  if (!session) return null;
  const adminAuth = getAdminAuth();

  try {
    const decoded = await adminAuth.verifySessionCookie(session, true);
    if (!decoded.email) return null;
    const admin = await isAdminEmail(decoded.email);
    if (!admin) return null;
    return decoded;
  } catch {
    return null;
  }
}
