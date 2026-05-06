'use server';

import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

const COLLECTION = 'galleryEditions';

const editionSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  slug: z.string().optional(),
  description: z.string().optional(),
  date: z.string().nullable().optional(),
  coverUrl: z.string().nullable().optional(),
  isPublished: z.boolean().default(true),
});

export async function getGalleryEditions() {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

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

  return editions;
}

export async function createGalleryEdition(data: z.infer<typeof editionSchema>) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const parsed = editionSchema.parse(data);
  const adminDb = getAdminDb();

  const ref = await adminDb.collection(COLLECTION).add({
    title: parsed.title.trim(),
    slug: parsed.slug?.trim() || parsed.title.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-'),
    description: parsed.description?.trim() ?? '',
    date: parsed.date ?? null,
    coverUrl: parsed.coverUrl ?? null,
    isPublished: parsed.isPublished ?? true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { success: true, id: ref.id };
}

export async function updateGalleryEdition(id: string, data: Partial<z.infer<typeof editionSchema>>) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing edition id');

  const adminDb = getAdminDb();
  
  const updates: any = {
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (data.title !== undefined) updates.title = data.title.trim();
  if (data.slug !== undefined) updates.slug = data.slug.trim();
  if (data.description !== undefined) updates.description = data.description.trim();
  if (data.date !== undefined) updates.date = data.date;
  if (data.coverUrl !== undefined) updates.coverUrl = data.coverUrl;
  if (data.isPublished !== undefined) updates.isPublished = data.isPublished;

  await adminDb.collection(COLLECTION).doc(id).set(updates, { merge: true });

  return { success: true };
}

export async function deleteGalleryEdition(id: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing edition id');

  const adminDb = getAdminDb();

  // Delete all images in subcollection first
  const imagesSnap = await adminDb.collection(COLLECTION).doc(id).collection('images').get();
  if (!imagesSnap.empty) {
    const batch = adminDb.batch();
    imagesSnap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  await adminDb.collection(COLLECTION).doc(id).delete();
  return { success: true };
}

export async function registerMedia(url: string, caption?: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!url) throw new Error('URL is required');

  const adminDb = getAdminDb();
  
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

  return { success: true, id: imageRef.id, editionId };
}
