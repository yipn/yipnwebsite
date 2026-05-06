'use server';

import { getAdminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

export async function getFAQs() {
  const db = getAdminDb();
  const snap = await db.collection('faqs').orderBy('order', 'asc').get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function createFAQ(data: any) {
  const db = getAdminDb();
  const docRef = await db.collection('faqs').add({
    ...data,
    createdAt: FieldValue.serverTimestamp(),
  });
  return docRef.id;
}

export async function updateFAQ(id: string, data: any) {
  const db = getAdminDb();
  await db.collection('faqs').doc(id).update({
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function deleteFAQ(id: string) {
  const db = getAdminDb();
  await db.collection('faqs').doc(id).delete();
}

export async function updateFAQOrder(items: { id: string, order: number }[]) {
  const db = getAdminDb();
  const batch = db.batch();
  items.forEach(item => {
    batch.update(db.collection('faqs').doc(item.id), { order: item.order });
  });
  await batch.commit();
}
