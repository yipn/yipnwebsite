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

// ─── Palette ─────────────────────────────────────────────────────────────────
const C = {
  dark:    [102,  55,  27] as [number, number, number], // #66371B
  tan:     [138,  98,  64] as [number, number, number], // #8A6240
  muted:   [155, 122,  92] as [number, number, number], // #9B7A5C
  cream:   [247, 241, 225] as [number, number, number], // #F7F1E1
  white:   [255, 255, 255] as [number, number, number],
  black:   [  0,   0,   0] as [number, number, number],
  divider: [232, 220, 200] as [number, number, number], // #E8DCC8
};

// ─── Layout Constants ─────────────────────────────────────────────────────────
const PAGE_W = 595.28; // A4 Width in pt
const PAGE_H = 841.89; // A4 Height in pt
const STRIP_W = 380;   // The "receipt strip" width
const STRIP_X = (PAGE_W - STRIP_W) / 2;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Center text horizontally within the strip. */
function centeredText(doc: jsPDF, text: string, y: number, offsetX = STRIP_X, maxW = STRIP_W) {
  const tw = doc.getTextWidth(text);
  doc.text(text, offsetX + (maxW - tw) / 2, y);
}

/** Draw a dashed horizontal line. */
function dashedLine(
  doc: jsPDF,
  x1: number, y: number, x2: number,
  dashLen = 5, gapLen = 4,
  color: [number, number, number] = C.divider,
  lw = 1,
) {
  doc.setDrawColor(...color);
  doc.setLineWidth(lw);
  let x = x1;
  while (x < x2) {
    doc.line(x, y, Math.min(x + dashLen, x2), y);
    x += dashLen + gapLen;
  }
}

// ─── Main Generator (Tickets) ────────────────────────────────────────────────
export async function generateTicketPDFBuffer(ticket: TicketData): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  // Background (Cream for the page)
  doc.setFillColor(...C.cream);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  // The Receipt Strip
  doc.setFillColor(...C.white);
  doc.rect(STRIP_X, 40, STRIP_W, PAGE_H - 80, 'F');
  
  // Subtle border
  doc.setDrawColor(...C.divider);
  doc.setLineWidth(0.5);
  doc.rect(STRIP_X, 40, STRIP_W, PAGE_H - 80, 'D');

  const margin = 40;
  let currY = 80;

  // Logo
  const LOGO_SIZE = 55;
  const logoX = STRIP_X + (STRIP_W - LOGO_SIZE) / 2;
  try {
    const logoPath = path.join(process.cwd(), 'public/images/logos/logo-black.png');
    const logoBase64 = fs.readFileSync(logoPath, 'base64');
    doc.addImage(logoBase64, 'PNG', logoX, currY, LOGO_SIZE, LOGO_SIZE);
    currY += LOGO_SIZE + 20;
  } catch { currY += 20; }

  // Branding
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...C.dark);
  centeredText(doc, 'YOGA IN THE PARK NAIROBI', currY);
  currY += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  centeredText(doc, 'OFFICIAL EVENT TICKET', currY);
  currY += 45;

  // Event Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...C.dark);
  const titleLines = doc.splitTextToSize(ticket.eventTitle.toUpperCase(), STRIP_W - margin * 2) as string[];
  for (const line of titleLines) {
    centeredText(doc, line, currY);
    currY += 22;
  }
  currY += 25;

  // Perforation
  dashedLine(doc, STRIP_X + 20, currY, STRIP_X + STRIP_W - 20, 5, 4, C.divider, 1);
  currY += 40;

  // Info Table
  const labelX = STRIP_X + margin;
  const valueX = STRIP_X + STRIP_W - margin;

  function receiptRow(label: string, value: string, y: number, isBold = false) {
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...C.muted);
    doc.text(label.toUpperCase(), labelX, y);
    
    doc.setTextColor(...C.dark);
    const valW = doc.getTextWidth(value);
    doc.text(value, valueX - valW, y);
  }

  receiptRow('Attendee', ticket.attendeeName, currY, true);
  currY += 25;
  receiptRow('Date', ticket.eventDate, currY);
  currY += 20;
  receiptRow('Time', ticket.eventTime, currY);
  currY += 20;
  receiptRow('Venue', ticket.eventLocation, currY);
  currY += 45;

  // QR Code
  const QR_SIZE = 140;
  const QR_X = STRIP_X + (STRIP_W - QR_SIZE) / 2;
  const qrDataUri = await QRCode.toDataURL(
    JSON.stringify({ ticketId: ticket.ticketId, eventId: ticket.eventId }),
    {
      margin: 1,
      width: QR_SIZE * 3,
      color: { dark: '#66371B', light: '#FFFFFF' },
      errorCorrectionLevel: 'H',
    },
  );
  doc.addImage(qrDataUri, 'PNG', QR_X, currY, QR_SIZE, QR_SIZE);
  currY += QR_SIZE + 25;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.tan);
  centeredText(doc, 'SCAN AT ENTRANCE', currY);
  currY += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  centeredText(doc, `#${ticket.ticketId}`, currY);

  // Footer
  doc.setFontSize(7);
  doc.setTextColor(...C.muted);
  centeredText(doc, 'yogaintheparknairobi.com', PAGE_H - 100);

  return Buffer.from(doc.output('arraybuffer'));
}

// ─── Merchandise Receipt Generator ───────────────────────────────────────────
interface ReceiptData {
  orderId: string;
  customerName: string;
  email: string;
  date: string;
  time: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  subtotal: number;
  total: number;
}

export async function generateMerchandiseReceiptPDFBuffer(data: ReceiptData): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  // Background
  doc.setFillColor(...C.cream);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  // Strip
  doc.setFillColor(...C.white);
  doc.rect(STRIP_X, 40, STRIP_W, PAGE_H - 80, 'F');
  doc.setDrawColor(...C.divider);
  doc.rect(STRIP_X, 40, STRIP_W, PAGE_H - 80, 'D');

  let currY = 80;
  const margin = 40;

  // Logo
  const LOGO_SIZE = 55;
  const logoX = STRIP_X + (STRIP_W - LOGO_SIZE) / 2;
  try {
    const logoPath = path.join(process.cwd(), 'public/images/logos/logo-black.png');
    const logoBase64 = fs.readFileSync(logoPath, 'base64');
    doc.addImage(logoBase64, 'PNG', logoX, currY, LOGO_SIZE, LOGO_SIZE);
    currY += LOGO_SIZE + 20;
  } catch { currY += 20; }

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...C.dark);
  centeredText(doc, 'YOGA IN THE PARK NAIROBI', currY);
  currY += 18;

  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  centeredText(doc, 'MERCHANDISE RECEIPT', currY);
  currY += 40;

  // Order Details
  const labelX = STRIP_X + margin;
  const valueX = STRIP_X + STRIP_W - margin;

  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  doc.text('ORDER ID:', labelX, currY);
  doc.setTextColor(...C.dark);
  doc.text(data.orderId, labelX + 60, currY);
  
  const dateTimeStr = `${data.date}  |  ${data.time}`;
  const dtW = doc.getTextWidth(dateTimeStr);
  doc.text(dateTimeStr, valueX - dtW, currY);
  currY += 25;

  doc.setTextColor(...C.muted);
  doc.text('CUSTOMER:', labelX, currY);
  doc.setTextColor(...C.dark);
  doc.text(data.customerName, labelX + 60, currY);
  currY += 30;

  // Items Table
  doc.setDrawColor(...C.divider);
  doc.line(labelX, currY, valueX, currY);
  currY += 15;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  doc.text('ITEM', labelX, currY);
  const qtyX = labelX + 180;
  doc.text('QTY', qtyX, currY);
  const priceX = valueX - 60;
  doc.text('PRICE', priceX, currY);
  currY += 15;

  doc.line(labelX, currY, valueX, currY);
  currY += 20;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...C.dark);
  data.items.forEach(item => {
    doc.text(item.name, labelX, currY, { maxWidth: 170 });
    doc.text(String(item.quantity), qtyX + 5, currY);
    const p = `KSh ${item.price.toLocaleString()}`;
    doc.text(p, valueX - doc.getTextWidth(p), currY);
    currY += 20;
  });

  currY += 10;
  doc.line(labelX, currY, valueX, currY);
  currY += 30;

  // Totals
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Subtotal', qtyX, currY);
  const sub = `KSh ${data.subtotal.toLocaleString()}`;
  doc.text(sub, valueX - doc.getTextWidth(sub), currY);
  currY += 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('TOTAL', qtyX, currY);
  const tot = `KSh ${data.total.toLocaleString()}`;
  doc.text(tot, valueX - doc.getTextWidth(tot), currY);
  currY += 50;

  // Footer Message
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  centeredText(doc, 'Thank you for supporting mindful gear.', currY);
  currY += 15;
  centeredText(doc, 'Visit us again soon.', currY);

  return Buffer.from(doc.output('arraybuffer'));
}
