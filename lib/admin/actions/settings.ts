'use server';

import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

export async function getSetting(key: string) {
  const adminDb = getAdminDb();
  const doc = await adminDb.collection('siteSettings').doc(key).get();
  if (!doc.exists) return null;
  return toJSON(doc.data());
}

export async function updateSetting(key: string, data: any) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const adminDb = getAdminDb();
  await adminDb.collection('siteSettings').doc(key).set({
    ...data,
    updatedAt: new Date(),
  }, { merge: true });

  return { ok: true };
}
