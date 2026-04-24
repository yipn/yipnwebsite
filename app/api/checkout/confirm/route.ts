import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';
import { sendConfirmationEmail } from '@/lib/email';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { reference, email, mpesaMessage } = body;

    if (!reference || !email || !mpesaMessage) {
      return NextResponse.json({ success: false, message: 'Missing required fields' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    const txRef = adminDb.collection('transactions').doc(reference);
    const doc = await txRef.get();

    if (!doc.exists) {
      return NextResponse.json({ success: false, message: 'Transaction reference not found' }, { status: 404 });
    }

    const data = doc.data()!;
    
    // Generate an Order Number
    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;

    const itemName = data.type === 'shop_buy_now' || data.type === 'shop_order' 
      ? (data.meta?.productName || 'Merchandise') 
      : data.type === 'event_ticket' 
      ? (data.meta?.title || 'Event Ticket')
      : 'Class Booking';

    const customerName = data.meta?.name || 'Customer';

    // Update the transaction
    await txRef.update({
      status: 'pending_verification',
      mpesaMessage,
      orderNumber,
      updatedAt: FieldValue.serverTimestamp(),
      'meta.email': email,
    });

    // Send confirmation email
    await sendConfirmationEmail({
      to: email,
      name: customerName,
      orderNumber,
      itemDescription: itemName,
      amount: data.amount,
    });

    return NextResponse.json({
      success: true,
      message: 'Payment confirmed and order placed.',
      orderNumber,
    });
  } catch (error: any) {
    console.error('Checkout Confirm Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
