import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  
  const adminDb = getAdminDb();
  
  try {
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

    return NextResponse.json({ subscribers, history });
  } catch (error) {
    console.error('Admin newsletter GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch newsletter data.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing subscriber id.' }, { status: 400 });

  const adminDb = getAdminDb();
  await adminDb.collection('subscribers').doc(id).delete();
  
  return NextResponse.json({ success: true });
}
