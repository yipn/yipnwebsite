import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  try {
    const editionsSnap = await adminDb.collection('galleryEditions').get();
    const allImages: any[] = [];

    for (const doc of editionsSnap.docs) {
      const imagesSnap = await adminDb
        .collection('galleryEditions')
        .doc(doc.id)
        .collection('images')
        .orderBy('createdAt', 'desc')
        .get();

      imagesSnap.forEach((img) => {
        allImages.push({
          id: img.id,
          editionId: doc.id,
          editionTitle: doc.data().title,
          ...(toJSON(img.data()) as Record<string, unknown>),
        });
      });
    }

    // Sort by createdAt descending
    allImages.sort((a, b) => {
      const timeA = a.createdAt?._seconds || 0;
      const timeB = b.createdAt?._seconds || 0;
      return timeB - timeA;
    });

    return NextResponse.json({ items: allImages });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
