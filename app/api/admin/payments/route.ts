import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { payHeroFetch, resolvePayHeroStatus } from '@/lib/payhero';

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
        chartData[dateStr] = { products: 0, tickets: 0, classes: 0 };
      });

      txSnap.docs.forEach((doc: any) => {
        const d = doc.data();
        if (d.status !== 'success' && d.status !== 'pending_verification') return;
        if (!d.createdAt) return;
        const dateStr = d.createdAt.toDate().toISOString().split('T')[0];
        if (chartData[dateStr]) {
          if (d.type === 'shop_order' || d.type === 'shop_buy_now') chartData[dateStr].products += (d.amount || 0);
          if (d.type === 'event_ticket') chartData[dateStr].tickets += (d.amount || 0);
        }
      });

      classSnap.docs.forEach((doc: any) => {
        const d = doc.data();
        if (!d.registeredAt) return;
        const dateStr = d.registeredAt.toDate().toISOString().split('T')[0];
        if (chartData[dateStr]) {
          chartData[dateStr].classes += (Number(d.classPrice) || 1500); // fallback 1500
        }
      });

      const items = last7Days.map(date => ({
        date,
        ...chartData[date]
      }));

      return NextResponse.json({ items });
    }

    if (type === 'class') {
      const snapshot = await db.collection('class_registrations')
        .orderBy('registeredAt', 'desc')
        .get();
      
      const items = snapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
        // Normalize for table
        customerName: doc.data().fullName,
        itemName: doc.data().classTitle,
        date: doc.data().registeredAt?.toDate().toISOString(),
        amount: doc.data().classPrice || 1500,
        status: doc.data().status || 'registered'
      }));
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

    // Sync pending items with PayHero in the background or await it if fast enough
    const pendingItems = items.filter((i: any) => 
      i.provider === 'payhero' && 
      (i.paymentStatus === 'pending' || i.paymentStatus === 'pending_verification')
    );

    if (pendingItems.length > 0) {
      // Fetch recent 100 payments once to cross-reference manual M-Pesa codes
      let recentPhData = '';
      try {
        const allPhRes = await payHeroFetch('/payments?limit=100');
        if (allPhRes.ok) {
          recentPhData = JSON.stringify(await allPhRes.json()).toUpperCase();
        }
      } catch (e) {}

      await Promise.all(pendingItems.slice(0, 10).map(async (item: any) => {
        try {
          if (!item.reference) return;
          
          let updatedToSuccessOrFailed = false;

          // 1. Check STK Push status natively (via external reference)
          const phRes = await payHeroFetch(`/payments?external_reference=${item.reference}`, { method: 'GET' });
          if (phRes.ok) {
            const phData = await phRes.json();
            const resolved = resolvePayHeroStatus(phData);
            if (resolved === 'success' || resolved === 'failed') {
              item.paymentStatus = resolved;
              await db.collection('transactions').doc(item.id).set({ status: resolved }, { merge: true });
              updatedToSuccessOrFailed = true;
            }
          }

          // 2. If STILL pending, check if the manual M-Pesa receipt code is in the recent raw PayHero transaction list!
          if (!updatedToSuccessOrFailed && item.paymentStatus === 'pending_verification' && item.mpesaMessage) {
             const code = item.mpesaMessage.trim().toUpperCase();
             if (code.length >= 8 && recentPhData.includes(code)) {
                item.paymentStatus = 'success';
                await db.collection('transactions').doc(item.id).set({ status: 'success' }, { merge: true });
             }
          }
        } catch (e) {
          // Ignore sync errors to not break dashboard
        }
      }));
    }

    return NextResponse.json({ items });
  } catch (error: any) {
    console.error('Payments API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
