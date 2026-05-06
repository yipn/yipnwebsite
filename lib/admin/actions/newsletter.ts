'use server';

import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';
import { FieldValue } from 'firebase-admin/firestore';

export async function getNewsletterData() {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  
  const adminDb = getAdminDb();
  
  // Fetch subscribers
  const subscribersSnapshot = await adminDb.collection('subscribers')
    .orderBy('subscribedAt', 'desc')
    .get();
  const subscribers = subscribersSnapshot.docs.map(doc => ({
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, any>)
  }));

  // Fetch history
  const historySnapshot = await adminDb.collection('newsletter_history')
    .orderBy('sentAt', 'desc')
    .limit(20)
    .get();
  const history = historySnapshot.docs.map(doc => ({
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, any>)
  }));

  // Fetch drafts
  const draftsSnapshot = await adminDb.collection('newsletter_drafts')
    .orderBy('updatedAt', 'desc')
    .get();
  const drafts = draftsSnapshot.docs.map(doc => ({
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, any>)
  }));

  return { subscribers, history, drafts };
}

export async function deleteSubscriber(id: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing subscriber id');

  const adminDb = getAdminDb();
  await adminDb.collection('subscribers').doc(id).delete();
  
  return { success: true };
}

export async function saveNewsletterDraft(data: { id?: string; subject: string; content: string; attachments?: string[] }) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const adminDb = getAdminDb();
  const { id, ...rest } = data;
  
  const payload = {
    ...rest,
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (id) {
    await adminDb.collection('newsletter_drafts').doc(id).set(payload, { merge: true });
    return { success: true, id };
  } else {
    const ref = await adminDb.collection('newsletter_drafts').add({
      ...payload,
      createdAt: FieldValue.serverTimestamp(),
    });
    return { success: true, id: ref.id };
  }
}

export async function deleteNewsletterDraft(id: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing draft id');

  const adminDb = getAdminDb();
  await adminDb.collection('newsletter_drafts').doc(id).delete();
  
  return { success: true };
}
