import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

/**
 * Manual Payment Confirmation
 * 
 * Allows admin to manually mark a transaction as "success" (Paid).
 * This is useful if the M-Pesa callback was missed or the user paid via another method.
 */
export async function POST(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

  try {
    const { reference } = await req.json();
    if (!reference) return NextResponse.json({ error: 'Reference required.' }, { status: 400 });

    const db = getAdminDb();
    const txRef = db.collection('transactions').doc(reference);
    const txSnap = await txRef.get();

    if (!txSnap.exists) {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }

    const txData = txSnap.data()!;
    
    // 1. Update Transaction Status
    await txRef.update({
      status: 'success',
      manualConfirmation: true,
      confirmedBy: admin.email,
      updatedAt: FieldValue.serverTimestamp(),
    });

    // 2. Handle Class Registration if applicable
    if (txData.type === 'class_subscription') {
      // Check if registration already exists
      const regSnap = await db.collection('class_registrations')
        .where('transactionId', '==', reference)
        .get();

      if (regSnap.empty) {
        await db.collection('class_registrations').add({
          transactionId: reference,
          mpesaReceiptNumber: 'MANUAL',
          fullName: txData.meta?.name || 'Unknown',
          email: txData.meta?.email || '',
          phone: txData.phone || '',
          planId: txData.meta?.planId || '',
          classTitle: txData.meta?.planLabel || 'Class Subscription',
          classPrice: txData.amount,
          status: 'confirmed',
          registeredAt: FieldValue.serverTimestamp(),
        });
      }
    }

    // 3. Save to unified payments collection
    try {
      const orderType = txData.type;
      const pType = orderType === 'event_ticket' ? 'ticket' : (orderType === 'class_subscription' ? 'class' : 'merchandise');
      await db.collection('payments').add({
        transactionId: reference,
        type: pType,
        originalType: orderType,
        amount: txData.amount || 0,
        customerName: txData.meta?.name || txData.meta?.fullName || 'Unknown',
        customerEmail: txData.meta?.email || '',
        itemName: txData.meta?.title || txData.meta?.planLabel || txData.meta?.productName || 'Unknown Item',
        mpesaReceiptNumber: 'MANUAL',
        timestamp: FieldValue.serverTimestamp(),
        status: 'success'
      });
    } catch (err) {
      console.error('Failed to save to unified payments collection:', err);
    }

    return NextResponse.json({ success: true, message: 'Transaction confirmed manually.' });
  } catch (error: any) {
    console.error('Manual Confirmation Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
