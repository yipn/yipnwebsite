import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { generateMerchandiseReceiptPDFBuffer } from '@/lib/pdf';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const db = getAdminDb();
    const txDoc = await db.collection('transactions').doc(id).get();

    if (!txDoc.exists) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const data = txDoc.data()!;
    
    // Check if it's a shop order
    if (!['shop_order', 'shop_buy_now'].includes(data.type)) {
       // Also allow class subscriptions if they want receipts for those
       if (data.type !== 'class_subscription') {
         return NextResponse.json({ error: 'Not a merchandise order' }, { status: 400 });
       }
    }

    const customerName = data.meta?.name || data.meta?.fullName || 'Valued Customer';
    const purchaseDate = data.createdAt ? data.createdAt.toDate().toLocaleDateString('en-KE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }) : new Date().toLocaleDateString();
    
    const purchaseTime = data.createdAt ? data.createdAt.toDate().toLocaleTimeString('en-KE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }) : new Date().toLocaleTimeString();

    const receiptData = {
      orderId: data.reference || id,
      customerName,
      email: data.meta?.email || '',
      date: purchaseDate,
      time: purchaseTime,
      items: data.meta?.items ? data.meta.items.map((item: any) => ({
        name: item.name,
        quantity: item.quantity || item.qty || 1,
        price: item.price || (data.meta.items.length === 1 ? data.amount : 0)
      })) : [
        { 
          name: data.meta?.productName || data.meta?.planLabel || 'Yoga Gear', 
          quantity: 1, 
          price: data.amount 
        }
      ],
      subtotal: data.amount,
      total: data.amount
    };

    const pdfBuffer = await generateMerchandiseReceiptPDFBuffer(receiptData);

    const safeName = customerName.replace(/[^a-z0-9 ]/gi, '');
    const safeDate = purchaseDate.replace(/[^a-z0-9 ]/gi, '');
    const filename = `${safeName} ${safeDate} - YIPN MERCH RECEIPT.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error('PDF Generation Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
