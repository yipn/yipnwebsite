import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { toJSON } from '@/lib/admin/response';
import { getAdminDb } from '@/lib/firebase/admin';

const COLLECTION = 'blog_posts';

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const snapshot = await adminDb.collection(COLLECTION).orderBy('createdAt', 'desc').get();
  const items = snapshot.docs.map((doc: any) => ({
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, unknown>),
  }));
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const { title, excerpt, content, image, author, category, tags, isPublished, slug, readTime, publishDate } = (await req.json()) as {
    title?: string;
    excerpt?: string;
    content?: string;
    image?: string;
    author?: string;
    category?: string;
    tags?: string[];
    isPublished?: boolean;
    slug?: string;
    readTime?: number;
    publishDate?: string;
  };

  if (!title?.trim() || !content?.trim()) {
    return NextResponse.json({ error: 'Title and content are required.' }, { status: 400 });
  }

  const normalizedSlug = (slug?.trim() || title.trim())
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

  const ref = await adminDb.collection(COLLECTION).add({
    title: title.trim(),
    excerpt: excerpt?.trim() || null,
    content: content.trim(),
    image: image?.trim() || null,
    imageUrl: image?.trim() || null,
    author: author?.trim() || 'YIPN Team',
    category: category?.trim() || 'Wellness',
    tags: Array.isArray(tags) ? tags.filter(Boolean) : [],
    isPublished: Boolean(isPublished),
    slug: normalizedSlug,
    readTime: typeof readTime === 'number' && readTime > 0 ? readTime : 5,
    publishDate: publishDate?.trim() || null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return NextResponse.json({ success: true, id: ref.id });
}

export async function PUT(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const { id, title, excerpt, content, image, author, category, tags, isPublished, slug, readTime, publishDate } = (await req.json()) as {
    id?: string;
    title?: string;
    excerpt?: string;
    content?: string;
    image?: string | null;
    author?: string;
    category?: string;
    tags?: string[];
    isPublished?: boolean;
    slug?: string;
    readTime?: number;
    publishDate?: string;
  };

  if (!id) return NextResponse.json({ error: 'Missing blog id.' }, { status: 400 });

  await adminDb.collection(COLLECTION).doc(id).set(
    {
      ...(title !== undefined ? { title: title.trim() } : {}),
      ...(excerpt !== undefined ? { excerpt: excerpt.trim() } : {}),
      ...(content !== undefined ? { content: content.trim() } : {}),
      ...(image !== undefined ? { image } : {}),
      ...(image !== undefined ? { imageUrl: image } : {}),
      ...(author !== undefined ? { author: author.trim() } : {}),
      ...(category !== undefined ? { category: category.trim() } : {}),
      ...(tags !== undefined ? { tags: Array.isArray(tags) ? tags.filter(Boolean) : [] } : {}),
      ...(isPublished !== undefined ? { isPublished: Boolean(isPublished) } : {}),
      ...(slug !== undefined
        ? {
            slug: slug
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, '')
              .replace(/\s+/g, '-')
              .replace(/-+/g, '-'),
          }
        : {}),
      ...(readTime !== undefined ? { readTime: typeof readTime === 'number' && readTime > 0 ? readTime : 5 } : {}),
      ...(publishDate !== undefined ? { publishDate: publishDate || null } : {}),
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
  if (!id) return NextResponse.json({ error: 'Missing blog id.' }, { status: 400 });

  await adminDb.collection(COLLECTION).doc(id).delete();
  return NextResponse.json({ success: true });
}
