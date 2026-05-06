'use server';

import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

const COLLECTION = 'products';

const variantSchema = z.object({
  label: z.string(),
  values: z.array(z.string()),
});

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  price: z.number().min(0, 'Price must be a valid number'),
  images: z.array(z.string()).default([]),
  variants: z.array(variantSchema).default([]),
  description: z.string().optional(),
  comparePrice: z.number().nullable().optional(),
  sku: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
  slug: z.string().optional(),
  stock: z.number().nullable().optional(),
  isPublished: z.boolean().default(true),
});

export async function getProducts() {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const adminDb = getAdminDb();
  const snapshot = await adminDb.collection(COLLECTION).orderBy('createdAt', 'desc').get();
  
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, unknown>),
  }));
}

export async function createProduct(data: z.infer<typeof productSchema>) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const parsed = productSchema.parse(data);
  const adminDb = getAdminDb();
  
  const ref = await adminDb.collection(COLLECTION).add({
    name: parsed.name.trim(),
    description: parsed.description?.trim() ?? '',
    comparePrice: parsed.comparePrice ?? null,
    sku: parsed.sku?.trim() ?? '',
    category: parsed.category?.trim() ?? '',
    tags: parsed.tags ?? [],
    slug: parsed.slug?.trim() ?? '',
    stock: parsed.stock ?? null,
    isPublished: parsed.isPublished ?? true,
    price: parsed.price,
    images: parsed.images ?? [],
    variants: parsed.variants ?? [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { success: true, id: ref.id };
}

export async function updateProduct(id: string, data: Partial<z.infer<typeof productSchema>>) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing product id');

  const adminDb = getAdminDb();
  
  const updates: any = {
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (data.name !== undefined) updates.name = data.name.trim();
  if (data.description !== undefined) updates.description = data.description.trim();
  if (data.price !== undefined) updates.price = data.price;
  if (data.comparePrice !== undefined) updates.comparePrice = data.comparePrice;
  if (data.sku !== undefined) updates.sku = data.sku.trim();
  if (data.category !== undefined) updates.category = data.category.trim();
  if (data.tags !== undefined) updates.tags = data.tags;
  if (data.slug !== undefined) updates.slug = data.slug.trim();
  if (data.stock !== undefined) updates.stock = data.stock;
  if (data.isPublished !== undefined) updates.isPublished = data.isPublished;
  if (data.images !== undefined) updates.images = data.images;
  if (data.variants !== undefined) updates.variants = data.variants;

  await adminDb.collection(COLLECTION).doc(id).set(updates, { merge: true });

  return { success: true };
}

export async function deleteProduct(id: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing product id');

  const adminDb = getAdminDb();
  await adminDb.collection(COLLECTION).doc(id).delete();
  
  return { success: true };
}
