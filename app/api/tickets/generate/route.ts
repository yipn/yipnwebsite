import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase/admin';
import { sendTicketEmail } from '@/lib/email';
import { generateTicketPDFBuffer } from '@/lib/pdf';

const generateTicketId = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = (n: number) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `YIPN-${seg(4)}-${seg(4)}`;
};

export async function POST(request: Request) {
  try {
    const { reference, event, ticketInfo } = await request.json();

    const adminDb = getAdminDb();
    
    let attendees = [];
    let buyerEmail = '';
    let buyerPhone = '';
    let eventData = event;
    
    if (reference) {
       // Paid event
       const txRef = adminDb.collection('transactions').doc(reference);
       const doc = await txRef.get();
       
       if (!doc.exists) {
         return NextResponse.json({ success: false, message: 'Transaction not found' }, { status: 404 });
       }
       
        const data = doc.data()!;
        if (data.status !== 'success' && data.status !== 'completed') {
           return NextResponse.json({ success: false, message: 'Transaction not completed' }, { status: 400 });
        }
        
        console.log(`Generating tickets for transaction ${reference}. Meta:`, JSON.stringify(data.meta));

        if (data.ticketsGenerated) {
           const ticketsSnap = await adminDb.collection('tickets').where('transactionId', '==', reference).get();
           const existingTickets = ticketsSnap.docs.map(d => ({ ...d.data(), id: d.id }));
           return NextResponse.json({ success: true, tickets: existingTickets, message: 'Already generated' });
        }
        
        // Robust attendee extraction
        if (data.meta?.attendees && Array.isArray(data.meta.attendees) && data.meta.attendees.length > 0) {
          attendees = data.meta.attendees;
        } else {
          attendees = [{ name: data.meta?.name || 'Yogi' }];
        }

        buyerEmail = data.meta?.email || '';
        buyerPhone = data.phone || data.meta?.phone || '';
        
        eventData = {
           id: data.meta?.eventId,
           title: data.meta?.eventTitle,
           date: data.meta?.eventDate,
           time: data.meta?.eventTime,
           location: data.meta?.eventLocation
        };
        
        // Mark as generated
        await txRef.update({ ticketsGenerated: true });
    } else {
       // Free event
       attendees = ticketInfo.attendees || [{ name: ticketInfo.name }];
       buyerEmail = ticketInfo.email;
       buyerPhone = ticketInfo.phone;
       if (!eventData || !buyerEmail) {
          return NextResponse.json({ success: false, message: 'Invalid data for free ticket' }, { status: 400 });
       }
    }
    
    // Generate tickets
    const tickets = attendees.map((att: any) => {
       const tId = generateTicketId();
       return {
          ticketId: tId,
          eventId: eventData.id,
          eventTitle: eventData.title,
          eventDate: eventData.date,
          eventTime: eventData.time || 'TBD',
          eventLocation: eventData.location || 'TBD',
          attendeeName: att.name,
          buyerEmail: buyerEmail,
          buyerPhone: buyerPhone || '',
          transactionId: reference || 'free',
          status: 'valid',
          createdAt: FieldValue.serverTimestamp()
       };
    });
    
    // Save to Firestore
    const batch = adminDb.batch();
    for (const t of tickets) {
       batch.set(adminDb.collection('tickets').doc(t.ticketId), t);
    }
    await batch.commit();
    
    // Generate PDFs
    const pdfBuffers = await Promise.all(tickets.map((t: any) => generateTicketPDFBuffer(t)));
    
    // Send email
    await sendTicketEmail({
       to: buyerEmail,
       name: attendees[0]?.name || 'Yogi',
       tickets,
       pdfBuffers
    });
    
    // Format response
    const safeTickets = tickets.map((t: any) => ({
       ticketId: t.ticketId,
       eventId: t.eventId,
       attendeeName: t.attendeeName,
       eventTitle: t.eventTitle
    }));
    
    return NextResponse.json({ success: true, tickets: safeTickets });
    
  } catch (error: any) {
    console.error('Ticket generation error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
