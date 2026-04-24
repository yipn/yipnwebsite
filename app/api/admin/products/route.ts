import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { toJSON } from '@/lib/admin/response';
import { getAdminDb } from '@/lib/firebase/admin';

const COLLECTION = 'products';

type ProductPayload = {
  name?: string;
  price?: number;
  images?: string[];
  variants?: Array<{ label: string; values: string[] }>;
  description?: string;
  comparePrice?: number | null;
  sku?: string;
  category?: string;
  tags?: string[];
  slug?: string;
  stock?: number | null;
  isPublished?: boolean;
};

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const snapshot = await adminDb.collection(COLLECTION).orderBy('createdAt', 'desc').get();
  const items = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(toJSON(doc.data()) as Record<string, unknown>),
  }));
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const payload = (await req.json()) as ProductPayload;
  if (!payload.name?.trim()) {
    return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });
  }
  if (typeof payload.price !== 'number' || Number.isNaN(payload.price)) {
    return NextResponse.json({ error: 'Price must be a valid number.' }, { status: 400 });
  }

  const ref = await adminDb.collection(COLLECTION).add({
    name: payload.name.trim(),
    description: payload.description?.trim() ?? '',
    comparePrice: payload.comparePrice ?? null,
    sku: payload.sku?.trim() ?? '',
    category: payload.category?.trim() ?? '',
    tags: payload.tags ?? [],
    slug: payload.slug?.trim() ?? '',
    stock: payload.stock ?? null,
    isPublished: payload.isPublished ?? true,
    price: payload.price,
    images: payload.images ?? [],
    variants: payload.variants ?? [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return NextResponse.json({ success: true, id: ref.id });
}

export async function PUT(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const adminDb = getAdminDb();

  const { id, ...payload } = (await req.json()) as ProductPayload & { id?: string };
  if (!id) return NextResponse.json({ error: 'Missing product id.' }, { status: 400 });

  await adminDb.collection(COLLECTION).doc(id).set(
    {
      ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
      ...(payload.description !== undefined ? { description: payload.description.trim() } : {}),
      ...(payload.price !== undefined ? { price: payload.price } : {}),
      ...(payload.comparePrice !== undefined ? { comparePrice: payload.comparePrice } : {}),
      ...(payload.sku !== undefined ? { sku: payload.sku.trim() } : {}),
      ...(payload.category !== undefined ? { category: payload.category.trim() } : {}),
      ...(payload.tags !== undefined ? { tags: payload.tags } : {}),
      ...(payload.slug !== undefined ? { slug: payload.slug.trim() } : {}),
      ...(payload.stock !== undefined ? { stock: payload.stock } : {}),
      ...(payload.isPublished !== undefined ? { isPublished: payload.isPublished } : {}),
      ...(payload.images !== undefined ? { images: payload.images } : {}),
      ...(payload.variants !== undefined ? { variants: payload.variants } : {}),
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
  if (!id) return NextResponse.json({ error: 'Missing product id.' }, { status: 400 });

  await adminDb.collection(COLLECTION).doc(id).delete();
  return NextResponse.json({ success: true });
}
