import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';

export async function POST(request: Request) {
  try {
    const { ticketId, expectedEventId } = await request.json();
    
    if (!ticketId) {
      return NextResponse.json({ success: false, message: 'Ticket ID is required' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    
    const ticketRef = adminDb.collection('tickets').doc(ticketId);
    const doc = await ticketRef.get();
    
    if (!doc.exists) {
       return NextResponse.json({ success: false, status: 'invalid', message: 'Ticket not found' });
    }
    
    const data = doc.data()!;

    if (expectedEventId && data.eventId !== expectedEventId) {
       return NextResponse.json({ 
         success: false, 
         status: 'wrong_event', 
         attendeeName: data.attendeeName, 
         message: 'Ticket is for a different event!' 
       });
    }
    
    if (data.status === 'used') {
       return NextResponse.json({ 
         success: true, 
         status: 'used', 
         attendeeName: data.attendeeName, 
         message: 'Ticket already used' 
       });
    }
    
    // Mark as used
    await ticketRef.update({
       status: 'used',
       checkedInAt: FieldValue.serverTimestamp()
    });
    
    return NextResponse.json({ 
      success: true, 
      status: 'valid', 
      attendeeName: data.attendeeName, 
      message: 'Ticket verified successfully' 
    });

  } catch (error: any) {
    console.error('Verify error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
