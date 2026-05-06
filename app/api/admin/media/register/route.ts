import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  
  const { url, caption } = await req.json();
  if (!url) return NextResponse.json({ error: 'URL is required.' }, { status: 400 });

  const adminDb = getAdminDb();
  const COLLECTION = 'galleryEditions';

  try {
    // 1. Find or create the "Site Assets" edition
    const editionsSnap = await adminDb.collection(COLLECTION)
      .where('slug', '==', 'site-assets')
      .limit(1)
      .get();
    
    let editionId: string;
    
    if (editionsSnap.empty) {
      const newEdition = await adminDb.collection(COLLECTION).add({
        title: 'Site Assets',
        slug: 'site-assets',
        description: 'Uploaded assets for home, classes, and other static sections.',
        isPublished: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      editionId = newEdition.id;
    } else {
      const firstDoc = editionsSnap.docs[0];
      editionId = firstDoc ? firstDoc.id : '';
    }

    // 2. Add the image to this edition
    const imageRef = await adminDb.collection(COLLECTION).doc(editionId).collection('images').add({
      url,
      caption: caption || '',
      order: Date.now(),
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ success: true, id: imageRef.id, editionId });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
