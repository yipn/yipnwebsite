import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get('key') || 'home';
  const adminDb = getAdminDb();

  try {
    const doc = await adminDb.collection('siteSettings').doc(key).get();
    if (!doc.exists) return NextResponse.json({ data: null });
    return NextResponse.json({ data: toJSON(doc.data()) });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  
  const { key, data } = await req.json();
  if (!key || !data) return NextResponse.json({ error: 'Key and data required.' }, { status: 400 });
  
  const adminDb = getAdminDb();
  try {
    await adminDb.collection('siteSettings').doc(key).set({
      ...data,
      updatedAt: new Date(),
    }, { merge: true });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
