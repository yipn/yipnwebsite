import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export async function GET(
  _req: NextRequest,
  { params }: { params: any },
) {
  try {
    const { slug } = await params;
    const adminDb = getAdminDb();

    const snap = await adminDb
      .collection('galleryEditions')
      .where('slug', '==', slug)
      .where('isPublished', '==', true)
      .limit(1)
      .get();

    if (snap.empty) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const doc = snap.docs[0];
    if (!doc) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const data = doc.data();
    const imagesSnap = await adminDb
      .collection('galleryEditions')
      .doc(doc.id)
      .collection('images')
      .orderBy('order', 'asc')
      .get();

    const images = imagesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
    return NextResponse.json({ edition: { id: doc.id, ...(data as Record<string, unknown>), images } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}