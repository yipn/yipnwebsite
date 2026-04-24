import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export const revalidate = 60; // Globally cache API response on Vercel Edge Network for 60 seconds

export async function GET() {
  try {
    const adminDb = getAdminDb();
    const snap = await adminDb
      .collection('galleryEditions')
      .where('isPublished', '==', true)
      .get();

    const editions = (await Promise.all(
      snap.docs.map(async (doc) => {
        const data = doc.data();
        if (data.slug === 'site-assets') return null;

        const imagesSnap = await adminDb.collection('galleryEditions').doc(doc.id).collection('images').get();
        return {
          id: doc.id,
          ...data,
          photoCount: imagesSnap.size,
          coverUrl: data.coverUrl ?? imagesSnap.docs[0]?.data()?.url ?? null,
        };
      }),
    )).filter(Boolean);

    // Sort descending by date in memory to bypass composite index requirements
    editions.sort((a: any, b: any) => {
      const timeA = new Date(a.date || 0).getTime();
      const timeB = new Date(b.date || 0).getTime();
      return timeB - timeA;
    });

    return NextResponse.json({ editions });
  } catch (error) {
    return NextResponse.json({ editions: [], error: String(error) }, { status: 500 });
  }
}
