import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';

const COLLECTION = 'galleryEditions';

export async function POST(req: NextRequest, { params }: { params: Promise<{ editionId: string }> }) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const { editionId } = await params;
  const { url, caption } = (await req.json()) as { url?: string; caption?: string };
  if (!url?.trim()) return NextResponse.json({ error: 'Image URL is required.' }, { status: 400 });

  const order = Date.now();
  const ref = await adminDb.collection(COLLECTION).doc(editionId).collection('images').add({
    url: url.trim(),
    caption: caption?.trim() ?? '',
    order,
    createdAt: FieldValue.serverTimestamp(),
  });

  const editionRef = adminDb.collection(COLLECTION).doc(editionId);
  const editionSnap = await editionRef.get();
  if (!editionSnap.get('coverUrl')) {
    await editionRef.set({ coverUrl: url.trim(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  }

  return NextResponse.json({ success: true, id: ref.id });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ editionId: string }> }) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const { editionId } = await params;
  const imageId = req.nextUrl.searchParams.get('imageId');
  if (!imageId) return NextResponse.json({ error: 'Missing image id.' }, { status: 400 });

  await adminDb.collection(COLLECTION).doc(editionId).collection('images').doc(imageId).delete();
  return NextResponse.json({ success: true });
}
