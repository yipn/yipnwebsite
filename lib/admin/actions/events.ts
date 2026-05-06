'use server';

import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

const COLLECTION = 'events';

const pricingOptionSchema = z.object({
  label: z.string(),
  amount: z.number()
});

const eventSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  slug: z.string().optional(),
  subtitle: z.string().optional(),
  description: z.string().min(1, 'Description is required'),
  date: z.string().min(1, 'Date is required'),
  endDate: z.string().optional(),
  time: z.string().min(1, 'Time is required'),
  location: z.string().min(1, 'Location is required'),
  locationDetail: z.string().optional(),
  type: z.string().min(1, 'Type is required'),
  images: z.array(z.string()).default([]),
  status: z.enum(['Active', 'Draft', 'Done']).default('Draft'),
  isActive: z.boolean().default(false),
  isFeatured: z.boolean().optional(),
  externalUrl: z.string().optional(),
  useExternalLink: z.boolean().optional(),
  ticketPrice: z.coerce.number().min(0).default(0),
  totalTickets: z.coerce.number().min(0).default(100),
  ticketsSold: z.coerce.number().min(0).default(0),
  pricingOptions: z.array(pricingOptionSchema).optional(),
  tags: z.array(z.string()).optional(),
  includes: z.array(z.string()).optional(),
  instructor: z.string().optional(),
});

export async function getEvents() {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const adminDb = getAdminDb();
  const snap = await adminDb.collection(COLLECTION).orderBy('date', 'desc').get();
  
  return snap.docs.map((doc: any) => ({
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, unknown>),
  }));
}

export async function getEventById(id: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const adminDb = getAdminDb();
  const doc = await adminDb.collection(COLLECTION).doc(id).get();
  if (!doc.exists) return null;
  
  return {
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, unknown>),
  };
}

export async function createEvent(data: z.infer<typeof eventSchema>) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const parsed = eventSchema.parse(data);
  const adminDb = getAdminDb();
  
  const ref = await adminDb.collection(COLLECTION).add({
    ...parsed,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { success: true, id: ref.id };
}

export async function updateEvent(id: string, data: Partial<z.infer<typeof eventSchema>>) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing event id');

  const adminDb = getAdminDb();
  
  const updates: any = {
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
  };

  await adminDb.collection(COLLECTION).doc(id).set(updates, { merge: true });

  return { success: true };
}

export async function deleteEvent(id: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing event id');

  const adminDb = getAdminDb();
  await adminDb.collection(COLLECTION).doc(id).delete();
  
  return { success: true };
}
