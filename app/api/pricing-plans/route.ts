import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export async function GET() {
  try {
    const db = getAdminDb();
    const items = (await db.collection('pricingPlans')
      .orderBy('order', 'asc')
      .get()).docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      }));
    return NextResponse.json({ items });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
