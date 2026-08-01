import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST() {
  try {
    console.log('Starting migration...');
    const db = getAdminDb();
    const paymentsRef = db.collection('payments');
    
    // 1. Migrate Transactions (Tickets & Merchandise)
    const txSnap = await db.collection('transactions').where('status', '==', 'success').get();
    console.log(`Found ${txSnap.size} successful transactions to migrate.`);
    
    let count = 0;
    for (const doc of txSnap.docs) {
      const data = doc.data();
      
      const existing = await paymentsRef.where('transactionId', '==', doc.id).get();
      if (!existing.empty) continue;
      
      let pType = 'merchandise';
      if (data.type === 'event_ticket') pType = 'ticket';
      else if (data.type === 'class_subscription') pType = 'class';
      
      await paymentsRef.add({
        transactionId: doc.id,
        type: pType,
        originalType: data.type || 'unknown',
        amount: data.amount || 0,
        customerName: data.meta?.name || data.meta?.fullName || 'Unknown',
        customerEmail: data.meta?.email || '',
        itemName: data.meta?.title || data.meta?.planLabel || data.meta?.productName || 'Unknown Item',
        mpesaReceiptNumber: data.mpesaReceiptNumber || 'MIGRATED',
        timestamp: data.createdAt || data.updatedAt || FieldValue.serverTimestamp(),
        status: 'success'
      });
      count++;
    }
    
    // 2. Migrate Class Registrations
    const classSnap = await db.collection('class_registrations').where('status', '==', 'confirmed').get();
    console.log(`Found ${classSnap.size} confirmed class registrations to migrate.`);
    
    for (const doc of classSnap.docs) {
      const data = doc.data();
      
      const existing = await paymentsRef.where('transactionId', '==', data.transactionId || doc.id).get();
      if (!existing.empty) continue;
      
      await paymentsRef.add({
        transactionId: data.transactionId || doc.id,
        type: 'class',
        originalType: 'class_subscription',
        amount: data.classPrice || 0,
        customerName: data.fullName || 'Unknown',
        customerEmail: data.email || '',
        itemName: data.classTitle || 'Class Subscription',
        mpesaReceiptNumber: data.mpesaReceiptNumber || 'MIGRATED',
        timestamp: data.registeredAt || FieldValue.serverTimestamp(),
        status: 'success'
      });
      count++;
    }
    
    return NextResponse.json({ success: true, message: `Successfully migrated ${count} records into the 'payments' collection.` });
  } catch (error: any) {
    console.error('Migration failed:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
