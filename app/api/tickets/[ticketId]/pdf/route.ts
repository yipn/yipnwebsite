import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { generateTicketPDFBuffer } from '@/lib/pdf';

export async function GET(request: Request, { params }: { params: Promise<{ ticketId: string }> }) {
  try {
    const { ticketId } = await params;
    const adminDb = getAdminDb();
    const doc = await adminDb.collection('tickets').doc(ticketId).get();
    
    if (!doc.exists) {
      return new NextResponse('Ticket not found', { status: 404 });
    }
    
    const buffer = await generateTicketPDFBuffer(doc.data() as any);
    
    return new NextResponse(buffer as any, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Ticket-${ticketId}.pdf"`,
      }
    });
  } catch (error) {
    console.error('PDF Generation Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
