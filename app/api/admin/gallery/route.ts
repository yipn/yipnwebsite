import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { toJSON } from '@/lib/admin/response';
import { getAdminDb } from '@/lib/firebase/admin';

const COLLECTION = 'galleryEditions';

type EditionPayload = {
  id?: string;
  title?: string;
  slug?: string;
  description?: string;
  date?: string | null;
  coverUrl?: string | null;
  isPublished?: boolean;
};

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const snapshot = await adminDb.collection(COLLECTION).orderBy('createdAt', 'desc').get();
  const editions = (await Promise.all(
    snapshot.docs.map(async (doc) => {
      const data = doc.data();
      if (data.slug === 'site-assets') return null;

      const imagesSnap = await adminDb.collection(COLLECTION).doc(doc.id).collection('images').orderBy('order', 'asc').get();
      const images = imagesSnap.docs.map((img) => ({
        id: img.id,
        ...(toJSON(img.data()) as Record<string, unknown>),
      }));
      return { id: doc.id, ...(toJSON(data) as Record<string, unknown>), images };
    }),
  )).filter(Boolean);
  return NextResponse.json({ editions });
}

export async function POST(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const payload = (await req.json()) as EditionPayload;
  if (!payload.title?.trim()) {
    return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
  }

  const ref = await adminDb.collection(COLLECTION).add({
    title: payload.title.trim(),
    slug: payload.slug?.trim() || payload.title.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-'),
    description: payload.description?.trim() ?? '',
    date: payload.date ?? null,
    coverUrl: payload.coverUrl ?? null,
    isPublished: payload.isPublished ?? true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return NextResponse.json({ success: true, id: ref.id });
}

export async function PUT(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const { id, ...payload } = (await req.json()) as EditionPayload;
  if (!id) return NextResponse.json({ error: 'Missing edition id.' }, { status: 400 });

  await adminDb.collection(COLLECTION).doc(id).set(
    {
      ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
      ...(payload.slug !== undefined ? { slug: payload.slug.trim() } : {}),
      ...(payload.description !== undefined ? { description: payload.description.trim() } : {}),
      ...(payload.date !== undefined ? { date: payload.date ?? null } : {}),
      ...(payload.coverUrl !== undefined ? { coverUrl: payload.coverUrl ?? null } : {}),
      ...(payload.isPublished !== undefined ? { isPublished: payload.isPublished } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing edition id.' }, { status: 400 });

  const imagesSnap = await adminDb.collection(COLLECTION).doc(id).collection('images').get();
  if (!imagesSnap.empty) {
    const batch = adminDb.batch();
    imagesSnap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
  await adminDb.collection(COLLECTION).doc(id).delete();
  return NextResponse.json({ success: true });
}
