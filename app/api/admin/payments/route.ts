import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const db = getAdminDb();

    if (type === 'dashboard') {
      const [txSnap, classSnap] = await Promise.all([
        db.collection('transactions').get(),
        db.collection('class_registrations').where('status', '==', 'confirmed').get()
      ]);

      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.toISOString().split('T')[0];
      }).reverse(); // older to newer

      const chartData: Record<string, { products: number, tickets: number, classes: number }> = {};
      last7Days.forEach(dateStr => {
        if (dateStr) chartData[dateStr] = { products: 0, tickets: 0, classes: 0 };
      });

      txSnap.docs.forEach((doc: any) => {
        const d = doc.data();
        if (d.status !== 'success' && d.status !== 'pending_verification') return;
        if (!d.createdAt) return;
        const dateStr = d.createdAt.toDate().toISOString().split('T')[0] as string;
        const entry = chartData[dateStr];
        if (entry) {
          if (d.type === 'shop_order' || d.type === 'shop_buy_now') entry.products += (d.amount || 0);
          if (d.type === 'event_ticket') entry.tickets += (d.amount || 0);
        }
      });

      classSnap.docs.forEach((doc: any) => {
        const d = doc.data();
        if (!d.registeredAt) return;
        const dateStr = d.registeredAt.toDate().toISOString().split('T')[0] as string;
        const entry = chartData[dateStr];
        if (entry) {
          entry.classes += (Number(d.classPrice) || 1500);
        }
      });

      const items = last7Days.map(date => {
        const d = date ?? '';
        return {
          date: d,
          ...(chartData[d] ?? { products: 0, tickets: 0, classes: 0 })
        };
      });

      return NextResponse.json({ items });
    }

    if (type === 'class') {
      const snapshot = await db.collection('transactions')
        .where('type', '==', 'class_subscription')
        .get();
      
      const items = snapshot.docs.map((doc: any) => {
        const d = doc.data();
        return {
          id: doc.id,
          ...d,
          customerName: d.meta?.name || d.meta?.fullName || 'Unknown',
          itemName: d.meta?.planLabel || 'Class Subscription',
          date: d.createdAt?.toDate().toISOString(),
          timestamp: d.createdAt?.toMillis() || 0,
          mpesaReceiptNumber: d.mpesaReceiptNumber || '',
          status: d.status || 'pending'
        };
      });
      items.sort((a: any, b: any) => b.timestamp - a.timestamp);
      return NextResponse.json({ items });
    }

    // Default: Transactions (tickets or merchandise)
    let query = db.collection('transactions');
    
    if (type === 'ticket') {
      query = query.where('type', '==', 'event_ticket') as any;
    } else if (type === 'merchandise') {
      query = query.where('type', 'in', ['shop_order', 'shop_buy_now']) as any;
    }

    const snapshot = await (query as any).get();
    
    let items = snapshot.docs.map((doc: any) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        customerName: type === 'ticket' ? (data.meta?.attendees?.[0]?.name || data.meta?.name || 'Unknown') : (data.meta?.name || 'Unknown'),
        itemName: type === 'ticket' ? (data.meta?.eventTitle || data.meta?.title || 'Event Ticket') : (data.meta?.productName || 'Shop Order'),
        date: data.createdAt?.toDate().toISOString(),
        timestamp: data.createdAt?.toMillis() || 0,
        paymentStatus: data.status // 'success', 'pending', 'failed'
      };
    });

    items.sort((a: any, b: any) => b.timestamp - a.timestamp);

    return NextResponse.json({ items });
  } catch (error: any) {
    console.error('Payments API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
