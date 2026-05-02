import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

/**
 * Payment Status Check
 *
 * Returns the current status of a transaction from Firestore.
 * Unlike the old PayHero implementation, we don't poll an external API —
 * the Daraja callback keeps Firestore up to date.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get('reference');

  if (!reference) {
    return NextResponse.json(
      { success: false, message: 'Reference is required' },
      { status: 400 }
    );
  }

  try {
    const adminDb = getAdminDb();
    const txRef = adminDb.collection('transactions').doc(reference);
    const txSnap = await txRef.get();

    if (!txSnap.exists) {
      return NextResponse.json(
        { success: false, message: 'Transaction not found' },
        { status: 404 }
      );
    }

    const data = txSnap.data() as {
      status?: string;
      mpesaReceiptNumber?: string;
    } | undefined;

    return NextResponse.json({
      success: true,
      status: data?.status || 'pending',
      mpesaReceiptNumber: data?.mpesaReceiptNumber || null,
    });
  } catch (error: any) {
    console.error('Status Check Error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
