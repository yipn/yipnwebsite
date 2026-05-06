'use server';

import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { toJSON } from '@/lib/admin/response';

export async function getDashboardPayments() {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();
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
    
    const createdAt = d.createdAt || d.updatedAt;
    if (!createdAt) return;

    try {
      const dateObj = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
      if (isNaN(dateObj.getTime())) return;
      
      const dateStr = dateObj.toISOString().split('T')[0];
      const entry = chartData[dateStr];
      if (entry) {
        if (d.type === 'shop_order' || d.type === 'shop_buy_now' || d.type === 'merchandise') entry.products += (d.amount || 0);
        if (d.type === 'event_ticket' || d.type === 'ticket') entry.tickets += (d.amount || 0);
      }
    } catch (e) {
      console.error('Error processing dashboard transaction date:', e);
    }
  });

  classSnap.docs.forEach((doc: any) => {
    const d = doc.data();
    const date = d.registeredAt || d.createdAt;
    if (!date) return;
    
    try {
      const dateObj = date.toDate ? date.toDate() : new Date(date);
      if (isNaN(dateObj.getTime())) return;

      const dateStr = dateObj.toISOString().split('T')[0];
      const entry = chartData[dateStr];
      if (entry) {
        entry.classes += (Number(d.classPrice) || 1500);
      }
    } catch (e) {
      console.error('Error processing dashboard class date:', e);
    }
  });

  return last7Days.map(date => {
    const d = date ?? '';
    return {
      date: d,
      ...(chartData[d] ?? { products: 0, tickets: 0, classes: 0 })
    };
  });
}

export async function getPayments(type: 'class' | 'ticket' | 'merchandise') {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();

  // Helper to sanitize firestore data for client components
  const sanitize = (id: string, d: any) => {
    const clean: any = { id };
    for (const key in d) {
      const val = d[key];
      if (!val) {
        clean[key] = val;
      } else if (typeof val.toDate === 'function') {
        // Convert Timestamps to numbers
        clean[key] = val.toMillis();
      } else if (typeof val === 'object' && !Array.isArray(val)) {
        // Recursively handle objects (like meta)
        clean[key] = JSON.parse(JSON.stringify(val));
      } else {
        clean[key] = val;
      }
    }
    return clean;
  };

  if (type === 'class') {
    const [regSnap, txSnap] = await Promise.all([
      db.collection('class_registrations').get(),
      db.collection('transactions').where('type', '==', 'class_subscription').get()
    ]);
    
    const items: any[] = [];
    
    regSnap.docs.forEach((doc: any) => {
      const d = doc.data();
      const createdAt = d.registeredAt || d.createdAt;
      const base = sanitize(doc.id, d);
      items.push({
        ...base,
        customerName: d.customerName || d.fullName || d.name || d.meta?.name || 'Unknown',
        email: d.customerEmail || d.email || d.meta?.email || '',
        phone: d.customerPhone || d.phone || d.meta?.phone || '',
        itemName: d.classTitle || d.meta?.planLabel || 'Yoga Class',
        amount: Number(d.amount || d.totalAmount || d.classPrice || 0),
        date: createdAt?.toDate ? createdAt.toDate().toISOString() : new Date().toISOString(),
        timestamp: createdAt?.toMillis ? createdAt.toMillis() : (createdAt ? new Date(createdAt).getTime() : 0),
        status: d.status || 'pending',
        paymentStatus: d.status || 'pending'
      });
    });

    txSnap.docs.forEach((doc: any) => {
      const d = doc.data();
      if (!items.find(i => i.id === doc.id || (i.email === (d.meta?.email || d.customerEmail) && i.itemName === (d.meta?.planLabel || d.classTitle)))) {
        const createdAt = d.createdAt || d.updatedAt;
        const base = sanitize(doc.id, d);
        items.push({
          ...base,
          customerName: d.customerName || d.meta?.name || d.meta?.fullName || 'Unknown',
          email: d.customerEmail || d.meta?.email || '',
          phone: d.customerPhone || d.phone || d.meta?.phone || '',
          itemName: d.meta?.planLabel || 'Class Subscription',
          amount: Number(d.amount || d.totalAmount || 0),
          date: createdAt?.toDate ? createdAt.toDate().toISOString() : new Date().toISOString(),
          timestamp: createdAt?.toMillis ? createdAt.toMillis() : 0,
          status: d.status || 'pending',
          paymentStatus: d.status || 'pending'
        });
      }
    });

    items.sort((a: any, b: any) => b.timestamp - a.timestamp);
    return items;
  }

  if (type === 'ticket') {
    const [tktSnap, txSnap] = await Promise.all([
      db.collection('tickets').get(),
      db.collection('transactions').where('type', 'in', ['event_ticket', 'ticket']).get().catch(() => db.collection('transactions').get())
    ]);

    const items: any[] = [];

    tktSnap.docs.forEach((doc: any) => {
      const d = doc.data();
      const createdAt = d.createdAt || d.updatedAt;
      const base = sanitize(doc.id, d);
      items.push({
        ...base,
        customerName: d.customerName || d.attendeeName || d.buyerName || d.meta?.name || 'Unknown',
        email: d.customerEmail || d.buyerEmail || d.meta?.email || '',
        phone: d.customerPhone || d.buyerPhone || d.phone || '',
        itemName: d.eventTitle || d.meta?.eventTitle || 'Event Ticket',
        amount: Number(d.amount || d.totalAmount || 0),
        date: createdAt?.toDate ? createdAt.toDate().toISOString() : new Date().toISOString(),
        timestamp: createdAt?.toMillis ? createdAt.toMillis() : 0,
        status: d.status || 'confirmed',
        paymentStatus: d.status || 'confirmed'
      });
    });

    txSnap.docs.forEach((doc: any) => {
      const d = doc.data();
      const isTicket = d.type === 'event_ticket' || d.type === 'ticket';
      if (!isTicket) return;

      if (!items.find(i => i.id === doc.id || i.transactionId === doc.id)) {
        const createdAt = d.createdAt || d.updatedAt;
        const base = sanitize(doc.id, d);
        items.push({
          ...base,
          customerName: d.customerName || d.meta?.attendees?.[0]?.name || d.meta?.name || 'Unknown',
          email: d.customerEmail || d.meta?.email || '',
          phone: d.customerPhone || d.phone || d.meta?.phone || '',
          itemName: d.meta?.eventTitle || d.meta?.title || 'Event Purchase',
          amount: Number(d.amount || d.totalAmount || 0),
          date: createdAt?.toDate ? createdAt.toDate().toISOString() : new Date().toISOString(),
          timestamp: createdAt?.toMillis ? createdAt.toMillis() : 0,
          status: d.status || 'pending',
          paymentStatus: d.status || 'pending'
        });
      }
    });

    items.sort((a: any, b: any) => b.timestamp - a.timestamp);
    return items;
  }

  // Merchandise
  const snapshot = await db.collection('transactions').get();
  let items = snapshot.docs.map((doc: any) => {
    const data = doc.data();
    const createdAt = data.createdAt || data.updatedAt;
    const base = sanitize(doc.id, data);

    return {
      ...base,
      customerName: data.customerName || data.meta?.name || data.name || 'Unknown',
      email: data.customerEmail || data.email || data.meta?.email || '',
      phone: data.customerPhone || data.phone || data.meta?.phone || '',
      itemName: data.itemName || data.meta?.productName || data.productName || 'Shop Order',
      amount: Number(data.amount || data.totalAmount || 0),
      date: createdAt?.toDate ? createdAt.toDate().toISOString() : new Date().toISOString(),
      timestamp: createdAt?.toMillis ? createdAt.toMillis() : 0,
      paymentStatus: data.status || 'pending',
      status: data.status || 'pending'
    };
  });

  items = items.filter(i => i.type === 'shop_order' || i.type === 'shop_buy_now' || i.type === 'merchandise');
  items.sort((a: any, b: any) => b.timestamp - a.timestamp);

  return items;
}

export async function getEventPayments(eventId: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();
  const snapshot = await db.collection('transactions')
    .where('eventId', '==', eventId)
    .get();

  const items = snapshot.docs.map(doc => ({
    id: doc.id,
    ...toJSON(doc.data()) as any
  }));

  // Sort in-memory to avoid composite index requirement
  return items.sort((a, b) => {
    const dateA = new Date(a.createdAt || 0).getTime();
    const dateB = new Date(b.createdAt || 0).getTime();
    return dateB - dateA;
  });
}
