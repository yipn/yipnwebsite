'use server';

import { getAdminDb } from '@/lib/firebase/admin';
import { getAdminFromCookies } from '@/lib/admin/auth';
import { FieldValue } from 'firebase-admin/firestore';

export async function getFAQs() {
  const db = getAdminDb();
  let snap;
  try {
    snap = await db.collection('faqs').orderBy('order', 'asc').get();
  } catch (err: any) {
    // Fallback: if the index doesn't exist yet, fetch all and sort in-memory
    if (err.code === 9 /* FAILED_PRECONDITION — missing index */) {
      console.warn('[getFAQs] Firestore index missing for faqs.order, falling back to in-memory sort');
      snap = await db.collection('faqs').get();
    } else {
      throw err;
    }
  }
  const docs = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
  docs.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
  return docs;
}

export async function createFAQ(data: any) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();
  const docRef = await db.collection('faqs').add({
    ...data,
    createdAt: FieldValue.serverTimestamp(),
  });
  return docRef.id;
}

export async function updateFAQ(id: string, data: any) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();
  await db.collection('faqs').doc(id).update({
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function deleteFAQ(id: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();
  await db.collection('faqs').doc(id).delete();
}

export async function updateFAQOrder(items: { id: string, order: number }[]) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();
  const batch = db.batch();
  items.forEach(item => {
    batch.update(db.collection('faqs').doc(item.id), { order: item.order });
  });
  await batch.commit();
}
