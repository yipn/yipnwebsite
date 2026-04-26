import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';

interface TicketData {
  ticketId: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  attendeeName: string;
  buyerEmail: string;
}

export async function generateTicketPDFBuffer(ticket: TicketData): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [500, 750] // Vertical ticket format like a mobile boarding pass
  });

  // Background - Cream
  doc.setFillColor(247, 241, 225);
  doc.rect(0, 0, 500, 750, 'F');

  // Load Logo
  try {
    const logoPath = path.join(process.cwd(), 'public/images/logos/logo-black.png');
    const logoBase64 = fs.readFileSync(logoPath, 'base64');
    // Add logo centered at top
    doc.addImage(logoBase64, 'PNG', 200, 40, 100, 100);
  } catch (e) {
    console.warn('Could not load logo for PDF:', e);
  }

  // Divider line
  doc.setDrawColor(138, 98, 64); // C.tan
  doc.setLineWidth(1.5);
  doc.line(50, 160, 450, 160);

  // Event Details
  doc.setTextColor(102, 55, 27); // C.dark
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  
  // Center align event title
  const titleWidth = doc.getTextWidth(ticket.eventTitle);
  const titleX = (500 - titleWidth) / 2;
  doc.text(ticket.eventTitle, titleX, 200);

  doc.setFontSize(14);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(155, 122, 92); // C.muted
  
  const dateTimeStr = `${ticket.eventDate} | ${ticket.eventTime}`;
  const dtWidth = doc.getTextWidth(dateTimeStr);
  doc.text(dateTimeStr, (500 - dtWidth) / 2, 230);

  const locWidth = doc.getTextWidth(ticket.eventLocation);
  doc.text(ticket.eventLocation, (500 - locWidth) / 2, 255);

  // Ticket Holder Card Area
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(50, 290, 400, 100, 10, 10, 'F');
  
  doc.setTextColor(155, 122, 92);
  doc.setFontSize(12);
  doc.text('ADMIT ONE', 70, 320);
  
  doc.setTextColor(102, 55, 27);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(ticket.attendeeName, 70, 350);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(155, 122, 92);
  doc.text(`TICKET ID: ${ticket.ticketId}`, 70, 375);

  // Big QR Code
  const qrDataUri = await QRCode.toDataURL(JSON.stringify({
    ticketId: ticket.ticketId,
    eventId: ticket.eventId
  }), { margin: 1, width: 280, color: { dark: '#66371B', light: '#FFFFFF' } });

  // Center the QR Code
  doc.addImage(qrDataUri, 'PNG', 110, 410, 280, 280);

  // Footer text
  doc.setFontSize(10);
  doc.setTextColor(155, 122, 92);
  doc.text('Please present this QR code at the entrance.', 250, 720, { align: 'center' });

  // Buffer
  const buffer = Buffer.from(doc.output('arraybuffer'));
  return buffer;
}
