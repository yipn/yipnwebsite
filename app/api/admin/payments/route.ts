import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const db = getAdminDb();

    if (type === 'dashboard') {
      const snap = await db.collection('payments').get();
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.toISOString().split('T')[0];
      }).reverse(); // older to newer

      const chartData: Record<string, { products: number, tickets: number, classes: number }> = {};
      last7Days.forEach(dateStr => {
        if (dateStr) chartData[dateStr] = { products: 0, tickets: 0, classes: 0 };
      });

      snap.docs.forEach((doc: any) => {
        const d = doc.data();
        if (d.status !== 'success') return;
        if (!d.timestamp) return;
        const dateStr = d.timestamp.toDate().toISOString().split('T')[0] as string;
        const entry = chartData[dateStr];
        if (entry) {
          if (d.type === 'merchandise') entry.products += (d.amount || 0);
          if (d.type === 'ticket') entry.tickets += (d.amount || 0);
          if (d.type === 'class') entry.classes += (d.amount || 0);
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

    let query = db.collection('payments') as any;
    
    if (type === 'ticket') {
      query = query.where('type', '==', 'ticket');
    } else if (type === 'merchandise') {
      query = query.where('type', '==', 'merchandise');
    } else if (type === 'class') {
      query = query.where('type', '==', 'class');
    }

    const snapshot = await query.get();
    
    let items = snapshot.docs.map((doc: any) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        date: data.timestamp?.toDate().toISOString(),
        timestamp: data.timestamp?.toMillis() || 0,
        paymentStatus: data.status // 'success'
      };
    });

    items.sort((a: any, b: any) => b.timestamp - a.timestamp);

    return NextResponse.json({ items });
  } catch (error: any) {
    console.error('Payments API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
