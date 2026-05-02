import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';
import { initiateStkPush, formatPhoneNumber } from '@/lib/daraja';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, phone, type, meta } = body;

    // ── Validation ────────────────────────────────────────────────────────────
    if (!amount || !phone) {
      return NextResponse.json(
        { success: false, message: 'Amount and phone are required' },
        { status: 400 }
      );
    }

    if (Number(amount) <= 0) {
      return NextResponse.json(
        { success: false, message: 'Amount must be greater than 0' },
        { status: 400 }
      );
    }

    let formattedPhone: string;
    try {
      formattedPhone = formatPhoneNumber(phone);
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid phone number format' },
        { status: 400 }
      );
    }

    // ── Generate unique reference ─────────────────────────────────────────────
    const reference = `YIPN-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;

    // ── Create Firestore order (pending) ──────────────────────────────────────
    const adminDb = getAdminDb();
    await adminDb.collection('transactions').doc(reference).set({
      reference,
      amount: Number(amount),
      phone: formattedPhone,
      type: type || 'ticket',
      meta: meta || {},
      status: 'pending',
      provider: 'daraja',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // ── Determine M-Pesa display strings ──────────────────────────────────────
    let accountReference = 'YIPN';
    let transactionDesc = 'YIPN Payment';

    switch (type) {
      case 'event_ticket':
        accountReference = 'YIPN-TICKET';
        transactionDesc = 'Yoga Ticket';
        break;
      case 'shop_buy_now':
      case 'shop_order':
        accountReference = 'YIPN-MERCH';
        // Max 13 chars for TransactionDesc
        transactionDesc = meta?.productName ? String(meta.productName).substring(0, 13) : 'Yoga Merch';
        break;
      case 'class_subscription':
        accountReference = 'YIPN-CLASS';
        transactionDesc = 'Class Booking';
        break;
      default:
        accountReference = 'YIPN-PAYMENT';
        break;
    }

    // ── Initiate Daraja STK Push ──────────────────────────────────────────────
    const stkResult = await initiateStkPush({
      phone: formattedPhone,
      amount: Number(amount),
      reference: accountReference,
      description: transactionDesc,
    });

    // Store the CheckoutRequestID for callback matching
    if (stkResult.checkoutRequestId) {
      await adminDb.collection('transactions').doc(reference).update({
        checkoutRequestId: stkResult.checkoutRequestId,
        merchantRequestId: stkResult.merchantRequestId || '',
        pushSuccess: stkResult.success,
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      await adminDb.collection('transactions').doc(reference).update({
        pushSuccess: false,
        pushError: stkResult.errorMessage || 'STK Push failed',
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return NextResponse.json({
      success: true,
      reference,
      promptSuccess: stkResult.success,
      message: stkResult.success
        ? 'M-Pesa STK push initiated. Check your phone.'
        : `STK Push failed: ${stkResult.errorMessage}. Please try again.`,
    });
  } catch (error: any) {
    console.error('STK Push Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
