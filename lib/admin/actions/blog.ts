'use server';

import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

const COLLECTION = 'blog_posts';

const blogSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Title is required'),
  excerpt: z.string().optional(),
  content: z.string().min(1, 'Content is required'),
  image: z.string().url().optional().or(z.literal('')),
  author: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  isPublished: z.boolean().optional(),
  slug: z.string().optional(),
  readTime: z.coerce.number().min(1).optional(),
  publishDate: z.string().optional(),
});

export async function getBlogPosts() {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const adminDb = getAdminDb();
  const snapshot = await adminDb.collection(COLLECTION).orderBy('createdAt', 'desc').get();
  
  return snapshot.docs.map((doc: any) => ({
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, unknown>),
  }));
}

export async function createBlogPost(data: z.infer<typeof blogSchema>) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const parsed = blogSchema.parse(data);

  const normalizedSlug = (parsed.slug?.trim() || parsed.title.trim())
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

  const adminDb = getAdminDb();
  const ref = await adminDb.collection(COLLECTION).add({
    title: parsed.title.trim(),
    excerpt: parsed.excerpt?.trim() || null,
    content: parsed.content.trim(),
    image: parsed.image?.trim() || null,
    imageUrl: parsed.image?.trim() || null,
    author: parsed.author?.trim() || 'YIPN Team',
    category: parsed.category?.trim() || 'Wellness',
    tags: Array.isArray(parsed.tags) ? parsed.tags.filter(Boolean) : [],
    isPublished: Boolean(parsed.isPublished),
    slug: normalizedSlug,
    readTime: parsed.readTime && parsed.readTime > 0 ? parsed.readTime : 5,
    publishDate: parsed.publishDate?.trim() || null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { success: true, id: ref.id };
}

export async function updateBlogPost(id: string, data: Partial<z.infer<typeof blogSchema>>) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  if (!id) throw new Error('Missing blog id');

  const adminDb = getAdminDb();
  
  const updates: any = {
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (data.title !== undefined) updates.title = data.title.trim();
  if (data.excerpt !== undefined) updates.excerpt = data.excerpt?.trim() || null;
  if (data.content !== undefined) updates.content = data.content.trim();
  if (data.image !== undefined) {
    updates.image = data.image?.trim() || null;
    updates.imageUrl = data.image?.trim() || null;
  }
  if (data.author !== undefined) updates.author = data.author?.trim() || 'YIPN Team';
  if (data.category !== undefined) updates.category = data.category?.trim() || 'Wellness';
  if (data.tags !== undefined) updates.tags = Array.isArray(data.tags) ? data.tags.filter(Boolean) : [];
  if (data.isPublished !== undefined) updates.isPublished = Boolean(data.isPublished);
  if (data.slug !== undefined) {
    updates.slug = data.slug.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
  }
  if (data.readTime !== undefined) updates.readTime = data.readTime && data.readTime > 0 ? data.readTime : 5;
  if (data.publishDate !== undefined) updates.publishDate = data.publishDate?.trim() || null;

  await adminDb.collection(COLLECTION).doc(id).set(updates, { merge: true });

  return { success: true };
}

export async function deleteBlogPost(id: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');
  if (!id) throw new Error('Missing blog id');

  const adminDb = getAdminDb();
  await adminDb.collection(COLLECTION).doc(id).delete();
  
  return { success: true };
}
