import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('PayHero Webhook Received:', JSON.stringify(body).slice(0, 1000));

    // PayHero sends callbacks in various shapes. We defensively try all known paths.
    const responseBlock = body.response || body.Response || body;

    // Extract the external reference from multiple possible locations
    const externalReference =
      body.external_reference ||
      responseBlock.external_reference ||
      body.ExternalReference ||
      responseBlock.ExternalReference ||
      null;

    // Determine payment status – check all known success/failure signals
    let paymentStatus: 'success' | 'failed' = 'failed';

    const resultCode =
      responseBlock.ResultCode ??
      responseBlock.resultCode ??
      body.ResultCode ??
      body.resultCode;

    const statusStr: string =
      (body.status ?? responseBlock.status ?? responseBlock.Status ?? '').toString().toLowerCase();

    if (
      resultCode === 0 ||
      resultCode === '0' ||
      statusStr === 'success' ||
      statusStr === 'successful' ||
      statusStr === 'completed'
    ) {
      paymentStatus = 'success';
    }

    if (!externalReference) {
      console.error('Webhook missing external_reference. Full body:', body);
      // Always return 200 so PayHero stops retrying
      return NextResponse.json({ success: true });
    }

    try {
      const adminDb = getAdminDb();
      const txRef = adminDb.collection('transactions').doc(externalReference);
      const txSnap = await txRef.get();

      if (txSnap.exists) {
        await txRef.set(
          {
            status: paymentStatus,
            updatedAt: FieldValue.serverTimestamp(),
            webhookPayload: body,
          },
          { merge: true }
        );
        console.log(`Transaction ${externalReference} updated to: ${paymentStatus}`);
      } else {
        console.warn(`Transaction ${externalReference} not found in Firestore.`);
      }
    } catch (dbError) {
      console.error('Error updating Firestore from webhook:', dbError);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Webhook Error:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
