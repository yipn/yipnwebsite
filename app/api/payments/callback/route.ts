import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';

/**
 * Safaricom Daraja Callback Handler
 *
 * Safaricom POSTs the STK Push result here after the customer
 * enters (or cancels) their M-Pesa PIN.
 *
 * Callback payload shape:
 * {
 *   Body: {
 *     stkCallback: {
 *       MerchantRequestID: "...",
 *       CheckoutRequestID: "...",
 *       ResultCode: 0,          // 0 = success, anything else = failed
 *       ResultDesc: "...",
 *       CallbackMetadata: { Item: [...] }  // only present on success
 *     }
 *   }
 * }
 */
export async function POST(request: Request) {
  try {
    console.log('--- DARAJA CALLBACK START ---');
    const rawBody = await request.text();
    console.log('RAW BODY:', rawBody);
    
    let body;
    try {
      body = JSON.parse(rawBody);
    } catch (e) {
      console.error('Failed to parse callback body as JSON');
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const callback = body?.Body?.stkCallback;
    
    if (!callback) {
      console.error('Invalid callback payload — missing Body.stkCallback');
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const {
      CheckoutRequestID: checkoutRequestId,
      ResultCode: resultCode,
      ResultDesc: resultDesc,
      CallbackMetadata: metadata,
    } = callback;

    console.log(`CheckoutRequestID: ${checkoutRequestId}`);
    console.log(`ResultCode: ${resultCode}`);
    console.log(`ResultDesc: ${resultDesc}`);

    // Determine payment status
    const paymentStatus: 'success' | 'failed' = Number(resultCode) === 0 ? 'success' : 'failed';

    // Extract metadata items (only present on success)
    let mpesaReceiptNumber = '';
    let transactionDate = '';
    let phoneNumber = '';

    if (metadata?.Item && Array.isArray(metadata.Item)) {
      console.log('Metadata Items:', JSON.stringify(metadata.Item));
      for (const item of metadata.Item) {
        if (item.Name === 'MpesaReceiptNumber') mpesaReceiptNumber = String(item.Value || '');
        if (item.Name === 'TransactionDate') transactionDate = String(item.Value || '');
        if (item.Name === 'PhoneNumber') phoneNumber = String(item.Value || '');
      }
    }

    console.log(`Extracted MpesaReceiptNumber: ${mpesaReceiptNumber}`);

    if (!checkoutRequestId) {
      console.error('Callback missing CheckoutRequestID');
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    // ── Find the transaction by CheckoutRequestID ─────────────────────────────
    const adminDb = getAdminDb();
    let txDoc = null;
    let retries = 3;

    while (retries > 0) {
      const txQuery = await adminDb
        .collection('transactions')
        .where('checkoutRequestId', '==', checkoutRequestId)
        .limit(1)
        .get();

      if (!txQuery.empty) {
        txDoc = txQuery.docs[0];
        break;
      }

      console.warn(`Attempt ${4 - retries}: No transaction found for CheckoutRequestID: ${checkoutRequestId}. Retrying in 2s...`);
      await new Promise(resolve => setTimeout(resolve, 2000));
      retries--;
    }

    if (!txDoc) {
      console.error(`FINAL FAIL: No transaction found for CheckoutRequestID: ${checkoutRequestId}`);
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    const txData = txDoc.data();

    // ── Update Firestore ──────────────────────────────────────────────────────
    const updateData: Record<string, any> = {
      status: paymentStatus,
      resultCode,
      resultDesc,
      updatedAt: FieldValue.serverTimestamp(),
      callbackPayload: body,
    };

    if (paymentStatus === 'success') {
      updateData.mpesaReceiptNumber = mpesaReceiptNumber;
      updateData.mpesaCode = mpesaReceiptNumber; // User requested mpesaCode
      updateData.receiptNumber = mpesaReceiptNumber; // User requested receiptNumber
      updateData.mpesaTransactionDate = transactionDate;
      updateData.mpesaPhoneNumber = phoneNumber;
    }

    await txDoc.ref.update(updateData);
    console.log(`Transaction ${txDoc.id} updated to: ${paymentStatus} (Code: ${mpesaReceiptNumber})`);

    // ── Post-Payment Logic ────────────────────────────────────────────────────
    if (paymentStatus === 'success') {
      const orderType = txData.type;

      if (orderType === 'event_ticket' && !txData.ticketsGenerated) {
        try {
          const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://yogaintheparknairobi.com';
          await fetch(`${siteUrl}/api/tickets/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reference: txDoc.id }),
          });
        } catch (ticketErr) {
          console.error('Auto ticket generation failed:', ticketErr);
        }
      }

      if (orderType === 'class_subscription') {
        try {
          await adminDb.collection('class_registrations').add({
            transactionId: txDoc.id,
            mpesaReceiptNumber: mpesaReceiptNumber,
            mpesaCode: mpesaReceiptNumber,
            fullName: txData.meta?.name || 'Unknown',
            email: txData.meta?.email || '',
            phone: txData.phone || '',
            planId: txData.meta?.planId || '',
            classTitle: txData.meta?.planLabel || 'Class Subscription',
            classPrice: txData.amount,
            status: 'confirmed',
            registeredAt: FieldValue.serverTimestamp(),
          });
        } catch (classErr) {
          console.error('Class booking creation failed:', classErr);
        }
      }

      // Save to unified payments collection
      try {
        const pType = orderType === 'event_ticket' ? 'ticket' : (orderType === 'class_subscription' ? 'class' : 'merchandise');
        await adminDb.collection('payments').add({
          transactionId: txDoc.id,
          type: pType,
          originalType: orderType,
          amount: txData.amount || 0,
          customerName: txData.meta?.name || txData.meta?.fullName || 'Unknown',
          customerEmail: txData.meta?.email || '',
          itemName: txData.meta?.title || txData.meta?.planLabel || txData.meta?.productName || 'Unknown Item',
          mpesaReceiptNumber,
          timestamp: FieldValue.serverTimestamp(),
          status: 'success'
        });
      } catch (err) {
        console.error('Failed to save to unified payments collection:', err);
      }
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (error) {
    console.error('Daraja Callback Error:', error);
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
}
