import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

const COLLECTION = 'blog_posts';

export const revalidate = 60; // Globally cache API response on Vercel Edge Network for 60 seconds

export async function GET() {
  try {
    const adminDb = getAdminDb();
    const snapshot = await adminDb.collection(COLLECTION).orderBy('publishDate', 'desc').get();
    const items = snapshot.docs
      .map((doc: any) => {
        const raw = toJSON(doc.data()) as Record<string, unknown>;
        return {
          id: doc.id,
          ...raw,
        };
      })
      .filter((item: any) => item.isPublished !== false);

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] }, { status: 200 });
  }
}
