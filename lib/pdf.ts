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
  headerBg:[102,  55,  27] as [number, number, number], // #66371B (Exact theme dark)
  accent:  [122, 204, 122] as [number, number, number], // #7ACC7A (Exact theme accent)
  divider: [232, 220, 200] as [number, number, number], // #E8DCC8 (Exact theme pale)
};

// ─── Layout Constants ─────────────────────────────────────────────────────────
const W = 500;     // page width  (pt)
const H = 780;     // page height (pt)

const HEADER_H   = 215;  // dark hero band
const DETAILS_H  = 195;  // cream info section
const PERF_Y     = HEADER_H + DETAILS_H;  // 410 – perforation line
const QR_SECTION_Y = PERF_Y;
const QR_SECTION_H = H - PERF_Y;          // ~370 pt

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Draw a rounded rectangle (fill + optional stroke). */
function roundedRect(
  doc: jsPDF,
  x: number, y: number, w: number, h: number,
  r: number,
  fillColor?: [number, number, number],
  strokeColor?: [number, number, number],
  lineWidth = 1,
) {
  if (fillColor) {
    doc.setFillColor(...fillColor);
  }
  if (strokeColor) {
    doc.setDrawColor(...strokeColor);
    doc.setLineWidth(lineWidth);
    doc.roundedRect(x, y, w, h, r, r, fillColor && strokeColor ? 'FD' : strokeColor ? 'D' : 'F');
  } else if (fillColor) {
    doc.roundedRect(x, y, w, h, r, r, 'F');
  }
}

/** Center text horizontally within the page (or within a given width offset). */
function centeredText(doc: jsPDF, text: string, y: number, offsetX = 0, maxW = W) {
  const tw = doc.getTextWidth(text);
  doc.text(text, offsetX + (maxW - tw) / 2, y);
}

/** Draw a dashed horizontal line. */
function dashedLine(
  doc: jsPDF,
  x1: number, y: number, x2: number,
  dashLen = 6, gapLen = 5,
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

/** Draw a label + value pair (left-aligned within a column). */
function labelValue(
  doc: jsPDF,
  label: string, value: string,
  x: number, y: number,
  valueSize = 13,
) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...C.muted);
  doc.text(label.toUpperCase(), x, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(valueSize);
  doc.setTextColor(...C.dark);
  doc.text(value, x, y + 15);
}

// ─── Main Generator ───────────────────────────────────────────────────────────

export async function generateTicketPDFBuffer(ticket: TicketData): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [W, H],
  });

  // ── 1. Background ────────────────────────────────────────────────────────────
  doc.setFillColor(...C.cream);
  doc.rect(0, 0, W, H, 'F');

  // ── 2. Header Band (deep espresso) ───────────────────────────────────────────
  doc.setFillColor(...C.headerBg);
  doc.rect(0, 0, W, HEADER_H, 'F');

  // Gold accent stripe across the very top
  doc.setFillColor(...C.accent);
  doc.rect(0, 0, W, 5, 'F');

  // Logo — centered, with graceful fallback
  const LOGO_SIZE = 54;
  const logoX = (W - LOGO_SIZE) / 2;
  try {
    const logoPath = path.join(process.cwd(), 'public/images/logos/logo-black.png');
    const logoBase64 = fs.readFileSync(logoPath, 'base64');
    doc.addImage(logoBase64, 'PNG', logoX, 22, LOGO_SIZE, LOGO_SIZE);
  } catch {
    // Placeholder ring if logo missing
    doc.setDrawColor(...C.accent);
    doc.setLineWidth(2);
    doc.circle(W / 2, 22 + LOGO_SIZE / 2, LOGO_SIZE / 2, 'D');
  }

  // Gold pill badge: "OFFICIAL TICKET"
  const BADGE_W = 120, BADGE_H = 20;
  roundedRect(doc, (W - BADGE_W) / 2, 88, BADGE_W, BADGE_H, 10, C.accent);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...C.headerBg);
  centeredText(doc, 'OFFICIAL TICKET', 102);

  // Event title — large, white, bold
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(...C.white);

  // Wrap long titles across up to 2 lines
  const titleLines = doc.splitTextToSize(ticket.eventTitle.toUpperCase(), W - 80) as string[];
  const lineH = 32;
  const titleBlockH = titleLines.length * lineH;
  let titleY = 130 + (60 - titleBlockH) / 2;
  for (const line of titleLines) {
    centeredText(doc, line, titleY);
    titleY += lineH;
  }

  // Thin gold rule below title
  doc.setDrawColor(...C.accent);
  doc.setLineWidth(0.75);
  doc.line(60, HEADER_H - 12, W - 60, HEADER_H - 12);

  // ── 3. Details Section (cream) ───────────────────────────────────────────────
  const DY = HEADER_H;  // start of details section

  // Two-column info: Date|Time on left, Location on right
  const COL_L = 55, COL_R = 270;
  labelValue(doc, 'Date', ticket.eventDate,      COL_L, DY + 38);
  labelValue(doc, 'Time', ticket.eventTime,      COL_L, DY + 85);
  labelValue(doc, 'Venue', ticket.eventLocation, COL_R, DY + 38, 11);

  // Vertical separator between columns
  doc.setDrawColor(...C.divider);
  doc.setLineWidth(1);
  doc.line(248, DY + 28, 248, DY + 110);

  // Full-width attendee card
  const CARD_Y = DY + 122;
  roundedRect(doc, 45, CARD_Y, W - 90, 58, 8, C.white);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  doc.text('ADMIT ONE  ·  ATTENDEE', 65, CARD_Y + 18);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...C.dark);
  doc.text(ticket.attendeeName, 65, CARD_Y + 38);

  // Ticket ID — right-aligned inside card
  const idStr = `#${ticket.ticketId}`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...C.tan);
  doc.text(idStr, W - 65 - doc.getTextWidth(idStr), CARD_Y + 38);

  // ── 4. Perforation Divider ────────────────────────────────────────────────────
  // Notched semicircles on each edge
  const NOTCH_R = 14;
  doc.setFillColor(...C.cream);
  doc.circle(-1, PERF_Y, NOTCH_R, 'F');          // left notch (clip into margin)
  doc.circle(W + 1, PERF_Y, NOTCH_R, 'F');       // right notch

  dashedLine(doc, NOTCH_R + 8, PERF_Y, W - NOTCH_R - 8, 7, 5, C.divider, 1.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  centeredText(doc, '✂  TEAR HERE', PERF_Y - 5);

  // ── 5. QR Section (white card) ───────────────────────────────────────────────
  const QR_CARD_MARGIN = 38;
  roundedRect(
    doc,
    QR_CARD_MARGIN,
    PERF_Y + 18,
    W - QR_CARD_MARGIN * 2,
    QR_SECTION_H - 36,
    14,
    C.white,
  );

  // "SCAN TO ENTER" label
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...C.tan);
  centeredText(doc, 'SCAN TO ENTER', PERF_Y + 50);

  // Gold underline accent below label
  const labelW = doc.getTextWidth('SCAN TO ENTER');
  const labelX = (W - labelW) / 2;
  doc.setDrawColor(...C.accent);
  doc.setLineWidth(1.5);
  doc.line(labelX, PERF_Y + 55, labelX + labelW, PERF_Y + 55);

  // QR Code — black on white for maximum scanner contrast
  const QR_SIZE = 210;
  const QR_X = (W - QR_SIZE) / 2;
  const QR_Y = PERF_Y + 70;

  const qrDataUri = await QRCode.toDataURL(
    JSON.stringify({ ticketId: ticket.ticketId, eventId: ticket.eventId }),
    {
      margin: 1,
      width: QR_SIZE * 3,   // high-res source
      color: { dark: '#000000', light: '#FFFFFF' },
      errorCorrectionLevel: 'H',
    },
  );
  doc.addImage(qrDataUri, 'PNG', QR_X, QR_Y, QR_SIZE, QR_SIZE);

  // Thin border around QR for visual framing
  doc.setDrawColor(...C.divider);
  doc.setLineWidth(1);
  doc.roundedRect(QR_X - 4, QR_Y - 4, QR_SIZE + 8, QR_SIZE + 8, 6, 6, 'D');

  // Footer inside QR card
  const FOOTER_Y = QR_Y + QR_SIZE + 22;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...C.muted);
  centeredText(doc, 'Present this QR code at the entrance for admission.', FOOTER_Y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C.tan);
  centeredText(doc, `TICKET ID: ${ticket.ticketId}`, FOOTER_Y + 16);

  // ── 6. Outer page border (polished finish) ────────────────────────────────────
  doc.setDrawColor(...C.divider);
  doc.setLineWidth(1.5);
  doc.roundedRect(3, 3, W - 6, H - 6, 4, 4, 'D');

  // Done — return as Buffer
  return Buffer.from(doc.output('arraybuffer'));
}
