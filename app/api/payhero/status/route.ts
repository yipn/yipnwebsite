import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';
import { payHeroFetch, resolvePayHeroStatus } from '@/lib/payhero';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get('reference');

  if (!reference) {
    return NextResponse.json({ success: false, message: 'Reference is required' }, { status: 400 });
  }

  try {
    const adminDb = getAdminDb();
    const txRef = adminDb.collection('transactions').doc(reference);
    const txSnap = await txRef.get();

    if (!txSnap.exists) {
      return NextResponse.json({ success: false, message: 'Transaction not found' }, { status: 404 });
    }

    const data = txSnap.data() as { status?: string } | undefined;

    // If Firestore already has a terminal status (set by webhook), return it immediately.
    if (data?.status === 'success' || data?.status === 'failed') {
      return NextResponse.json({ success: true, status: data.status });
    }

    // Still pending — query PayHero directly so we don't depend on the webhook callback URL.
    try {
      const phRes = await payHeroFetch(`/payments?external_reference=${reference}`, {
        method: 'GET',
      });

      if (phRes.ok) {
        const phData = await phRes.json();
        console.log('PayHero status response:', JSON.stringify(phData).slice(0, 500));

        const resolved = resolvePayHeroStatus(phData);

        if (resolved === 'success' || resolved === 'failed') {
          // Update Firestore so future polls are instant
          await txRef.set(
            { status: resolved, updatedAt: FieldValue.serverTimestamp(), statusPayload: phData },
            { merge: true }
          );
          return NextResponse.json({ success: true, status: resolved });
        }
      }
    } catch (phErr) {
      console.error('PayHero direct status check failed:', phErr);
    }

    // Still genuinely pending
    return NextResponse.json({ success: true, status: 'pending' });
  } catch (error: any) {
    console.error('Status Check Error:', error);
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 });
  }
}
