import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export async function GET() {
  try {
    const db = getAdminDb();
    const snap = await db.collection('classes').get();
    
    const items = snap.docs
      .map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter((item: any) => item.isActive === true)
      .sort((a: any, b: any) => (a.title || '').localeCompare(b.title || ''));
    
    return NextResponse.json({ items });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
