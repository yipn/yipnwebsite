import nodemailer from 'nodemailer';
import { getAdminDb } from '@/lib/firebase/admin';
import { WHATSAPP_COMMUNITY_URL } from './constants';

// Reusable transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendConfirmationEmail({
  to,
  name,
  orderNumber,
  itemDescription,
  amount,
}: {
  to: string;
  name: string;
  orderNumber: string;
  itemDescription: string;
  amount: number;
}) {
  const htmlContent = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E8DCC8; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #66371B; color: #F7F1E1; padding: 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 24px; letter-spacing: 1px;">YOGA IN THE PARK</h1>
        <p style="margin: 8px 0 0 0; font-size: 14px; opacity: 0.9;">Order Confirmation</p>
      </div>
      <div style="padding: 32px 24px; color: #66371B;">
        <h2 style="margin-top: 0;">Hello ${name},</h2>
        <p>Thank you for your purchase! We have received your M-Pesa payment confirmation and your order is now complete.</p>
        
        <div style="background-color: #F0E8D8; border-radius: 8px; padding: 16px; margin: 24px 0;">
          <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: bold; color: #9B7A5C; text-transform: uppercase;">Order Details</p>
          <p style="margin: 4px 0;"><strong>Order Number:</strong> ${orderNumber}</p>
          <p style="margin: 4px 0;"><strong>Item(s):</strong> ${itemDescription}</p>
          <p style="margin: 4px 0;"><strong>Total Paid:</strong> KSh ${amount.toLocaleString()}</p>
        </div>

        <p>If you purchased an Event Ticket or Class, please save this email as proof of purchase, or download your PDF ticket from the website.</p>
        
        <p style="margin-top: 32px; font-size: 14px;">In light and wellness,<br/><strong>YIPN Team</strong></p>
      </div>
      <div style="background-color: #F7F1E1; padding: 16px; text-align: center; color: #9B7A5C; font-size: 12px;">
        &copy; ${new Date().getFullYear()} Yoga in the Park Nairobi
      </div>
    </div>
  `;

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('⚠️ SMTP credentials not configured. Skipping confirmation email.');
    console.log(`[Email Mock] To: ${to} | Order: ${orderNumber}`);
    return { success: true, mocked: true };
  }

  try {
    const info = await transporter.sendMail({
      from: `"Yoga in the Park" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to,
      subject: `Order Confirmation: ${orderNumber}`,
      html: htmlContent,
    });
    console.log('Confirmation email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending confirmation email:', error);
    return { success: false, error };
  }
}


// Check SMTP settings
function hasSmtpConfig() {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendWelcomeEmail(email: string) {
  return { success: true, mocked: true, disabled: true };
  if (!hasSmtpConfig()) {
    console.warn(`[Newsletter] SMTP not configured. Welcome email to ${email} skipped.`);
    return { success: true, mocked: true };
  }

  const unsubscribeUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/unsubscribe?email=${encodeURIComponent(email)}`;
  const classesUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/classes`;
  const whatsappUrl = WHATSAPP_COMMUNITY_URL;

  const htmlContent = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E8DCC8; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #66371B; color: #F7F1E1; padding: 32px 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 28px; letter-spacing: 1px; font-weight: bold;">YOGA IN THE PARK</h1>
      </div>
      
      <div style="padding: 40px 32px; color: #66371B; line-height: 1.6;">
        <h2 style="margin-top: 0; color: #66371B; font-size: 22px;">Hi there,</h2>
        <p>We are so glad you’ve decided to join the <strong>Yoga in the Park Nairobi</strong> family.</p>
        
        <p>Whether you’ve practiced with us under the sun at a major Edition, found your grounding at our weekly Karen Village sessions, or are just here to start your wellness journey, you’ve found a space where you belong.</p>
        
        <p>By joining this list, you’re now first in line for:</p>
        
        <ul style="padding-left: 20px;">
          <li style="margin-bottom: 10px;"><strong>Early Access:</strong> Be the first to know about our next "Editions" and the upcoming WellFest 2026.</li>
          <li style="margin-bottom: 10px;"><strong>Weekly Rituals:</strong> Updates and schedules for our intimate Saturday flows.</li>
          <li style="margin-bottom: 10px;"><strong>Wellness Bites:</strong> Curated tips, guided meditations, and our favorite "golden hour" playlists to keep your spirit high during the week.</li>
        </ul>

        <h3 style="margin-top: 32px; font-size: 18px; color: #8A6240;">What’s next?</h3>
        <p>If you’re ready to step onto the mat, you can check out our upcoming schedule or join our WhatsApp Community for real-time updates and sunset-gathering invites.</p>
        
        <div style="margin-top: 32px; text-align: center;">
          <a href="${classesUrl}" style="display: inline-block; background-color: #66371B; color: #F7F1E1; padding: 14px 28px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-right: 12px;">View Upcoming Classes</a>
          <a href="${whatsappUrl}" style="display: inline-block; background-color: #8A6240; color: #F7F1E1; padding: 14px 28px; border-radius: 10px; text-decoration: none; font-weight: bold;">Join the WhatsApp Tribe</a>
        </div>

        <p style="margin-top: 40px;">Thank you for choosing to awaken your spirit with us. We can’t wait to see you on the mat soon.</p>
        
        <p style="margin-top: 32px;">Stay mindful,<br/><strong>The Yoga in the Park Team</strong><br/>Nairobi, Kenya</p>
      </div>

      <div style="background-color: #F7F1E1; padding: 24px; text-align: center; color: #9B7A5C; font-size: 12px;">
        <p style="margin: 0 0 12px 0;">&copy; ${new Date().getFullYear()} Yoga in the Park Nairobi</p>
        <p style="margin: 0;">
          <a href="${unsubscribeUrl}" style="color: #9B7A5C; text-decoration: underline;">Unsubscribe</a> from these updates
        </p>
      </div>
    </div>
  `;

  return await transporter.sendMail({
    from: `"Yoga in the Park" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to: email,
    subject: "Welcome to the Flow | You’re officially part of the community ✨",
    html: htmlContent,
    headers: {
      'List-Unsubscribe': `<${process.env.NEXT_PUBLIC_APP_URL}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}>`
    }
  });
}

export async function sendNewsletterEmail({
  to,
  subject,
  content,
  attachments = [],
}: {
  to: string;
  subject: string;
  content: string;
  attachments?: string[];
}) {
  return { success: true, mocked: true, disabled: true };
  if (!hasSmtpConfig()) {
    console.warn(`[Newsletter] SMTP not configured. Newsletter to ${to} skipped.`);
    return { success: true, mocked: true };
  }
  const unsubscribeUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/unsubscribe?email=${encodeURIComponent(to)}`;

  const htmlContent = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E8DCC8; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #66371B; color: #F7F1E1; padding: 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 20px; letter-spacing: 1px;">YOGA IN THE PARK</h1>
      </div>
      
      <div style="padding: 32px 24px; color: #66371B; line-height: 1.6;">
        ${content}
      </div>

      <div style="background-color: #F7F1E1; padding: 20px; text-align: center; color: #9B7A5C; font-size: 11px;">
        <p style="margin: 0 0 8px 0;">&copy; ${new Date().getFullYear()} Yoga in the Park Nairobi</p>
        <p style="margin: 0;">
          Sent with love from Nairobi. <a href="${unsubscribeUrl}" style="color: #9B7A5C;">Unsubscribe</a>
        </p>
      </div>
    </div>
  `;

  const mailAttachments = attachments.map(url => ({
    filename: url.split('/').pop() || 'attachment',
    path: url
  }));

  return await transporter.sendMail({
    from: `"Yoga in the Park" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: subject,
    html: htmlContent,
    attachments: mailAttachments,
    headers: {
      'List-Unsubscribe': `<${process.env.NEXT_PUBLIC_APP_URL}/api/newsletter/unsubscribe?email=${encodeURIComponent(to)}>`
    }
  });
}

export async function sendContactAutoResponder(to: string, name: string) {
  return { success: true, mocked: true, disabled: true };
  if (!hasSmtpConfig()) return { mocked: true };

  const htmlContent = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E8DCC8; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #66371B; color: #F7F1E1; padding: 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 20px; letter-spacing: 1px;">YOGA IN THE PARK</h1>
      </div>
      <div style="padding: 32px 24px; color: #66371B; line-height: 1.6;">
        <h2 style="margin-top: 0;">Hi ${name},</h2>
        <p>Thanks for reaching out! We've received your message and are looking forward to connecting with you.</p>
        <p>Our team typically flows back to you within 24 hours. In the meantime, feel free to explore our upcoming sessions or join our <a href="${WHATSAPP_COMMUNITY_URL}" style="color: #8A6240; font-weight: bold; text-decoration: underline;">WhatsApp Community</a> for the latest updates.</p>
        <p style="margin-top: 24px;">Stay mindful,<br/><strong>The Yoga in the Park Team</strong></p>
      </div>
      <div style="background-color: #F7F1E1; padding: 16px; text-align: center; color: #9B7A5C; font-size: 11px;">
        &copy; ${new Date().getFullYear()} Yoga in the Park Nairobi
      </div>
    </div>
  `;

  return await transporter.sendMail({
    from: `"Yoga in the Park" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: "We've received your message! ✨ | Yoga in the Park",
    html: htmlContent,
  });
}

export async function sendContactNotification(data: { name: string; email: string; subject: string; message: string }) {
  return { success: true, mocked: true, disabled: true };
  if (!hasSmtpConfig()) return { mocked: true };

  const adminEmails = process.env.ADMIN_EMAILS || process.env.SMTP_USER || '';
  
  const htmlContent = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #2C1810; border: 1px solid #E8DCC8; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #F7F1E1; padding: 20px; border-bottom: 1px solid #E8DCC8;">
        <h2 style="margin: 0; color: #66371B; font-size: 18px;">New Contact Form Submission</h2>
      </div>
      <div style="padding: 24px; background-color: #ffffff;">
        <p style="margin: 0 0 16px 0;"><strong>From:</strong> ${data.name} (${data.email})</p>
        <p style="margin: 0 0 16px 0;"><strong>Subject:</strong> ${data.subject}</p>
        <div style="background-color: #F9F7F2; padding: 16px; border-radius: 8px; border-left: 4px solid #8A6240; margin-top: 10px;">
          <p style="margin: 0; white-space: pre-wrap; line-height: 1.5;">${data.message}</p>
        </div>
      </div>
      <div style="padding: 16px; background-color: #F7F1E1; text-align: center; font-size: 12px; color: #9B7A5C;">
          This message was sent from your website contact form.
      </div>
    </div>
  `;

  return await transporter.sendMail({
    from: `"Web Form" <${process.env.SMTP_USER}>`,
    to: adminEmails,
    subject: `New Inquiry: ${data.subject} | ${data.name}`,
    html: htmlContent,
    replyTo: data.email,
  });
}

// ─── Palette (inline-safe hex values) ────────────────────────────────────────
const C = {
  espresso: '#66371B', // Using exact theme dark
  dark:     '#66371B', // exact theme dark
  tan:      '#8A6240', // exact theme tan
  muted:    '#9B7A5C', // exact theme muted
  cream:    '#F7F1E1', // exact theme cream
  divider:  '#E8DCC8', // exact theme pale
  accent:   '#7ACC7A', // exact theme accent (was #D2A569)
  white:    '#FFFFFF',
  bodyBg:   '#F0EAD8', // exact theme light cream
};

// ─── Single ticket row for the summary block ─────────────────────────────────
function ticketRow(t: { attendeeName: string; ticketId: string }, isLast: boolean): string {
  return `
    <tr>
      <td style="
        padding: 16px 0;
        ${isLast ? '' : `border-bottom: 1px solid ${C.divider};`}
        vertical-align: middle;
      ">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
          <tr>
            <td>
              <span style="
                display: inline-block;
                background-color: ${C.accent};
                color: ${C.espresso};
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 9px;
                font-weight: bold;
                letter-spacing: 1.5px;
                text-transform: uppercase;
                padding: 3px 10px;
                border-radius: 20px;
                margin-bottom: 6px;
              ">Admit One</span>
              <p style="
                margin: 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 16px;
                font-weight: bold;
                color: ${C.dark};
                line-height: 1.3;
              ">${t.attendeeName}</p>
            </td>
            <td style="text-align: right; vertical-align: bottom; white-space: nowrap;">
              <span style="
                font-family: 'Courier New', Courier, monospace;
                font-size: 11px;
                color: ${C.muted};
                background-color: ${C.cream};
                border: 1px solid ${C.divider};
                border-radius: 4px;
                padding: 4px 8px;
                letter-spacing: 0.5px;
              ">#${t.ticketId}</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  `;
}

// ─── Full HTML email ──────────────────────────────────────────────────────────
function buildHtml({
  appUrl,
  name,
  tickets,
  eventTitle,
  year,
}: {
  appUrl: string;
  name: string;
  tickets: { attendeeName: string; ticketId: string }[];
  eventTitle: string;
  year: number;
}): string {

  const logoUrl   = `${appUrl}/images/logos/logo-black.png`;
  const ticketRows = tickets
    .map((t, i) => ticketRow(t, i === tickets.length - 1))
    .join('');

  const ticketWord = tickets.length === 1 ? 'ticket' : 'tickets';
  const attachNote = tickets.length === 1
    ? 'Your ticket is attached to this email as a PDF.'
    : `All ${tickets.length} tickets are attached to this email as PDFs.`;

  return /* html */`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>Your Tickets — ${eventTitle}</title>
</head>
<body style="
  margin: 0;
  padding: 0;
  background-color: ${C.bodyBg};
  -webkit-text-size-adjust: 100%;
">

  <!-- Pre-header (hidden preview text in inbox) -->
  <div style="display:none;font-size:1px;color:${C.bodyBg};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">
    Your ${ticketWord} for ${eventTitle} are ready — present the QR code at the entrance.
  </div>

  <!-- Outer wrapper -->
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
         style="background-color:${C.bodyBg}; padding: 40px 16px;">
    <tr>
      <td align="center">

        <!-- Email card -->
        <table width="600" cellpadding="0" cellspacing="0" role="presentation"
               style="
                 max-width: 600px;
                 width: 100%;
                 border-radius: 16px;
                 overflow: hidden;
                 border: 1px solid ${C.divider};
               ">

          <!-- ═══ HEADER ════════════════════════════════════════════════════ -->
          <tr>
            <td style="background-color: ${C.espresso}; padding: 0;">

              <!-- Top stripe -->
              <div style="height: 4px; background-color: ${C.accent};"></div>

              <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                <tr>
                  <!-- Logo -->
                  <td style="padding: 32px 36px 20px;" align="center">
                    <img
                      src="${logoUrl}"
                      alt="Yoga in the Park Nairobi"
                      width="72"
                      height="72"
                      style="display: block; border: 0; border-radius: 50%; background-color: ${C.accent}; padding: 2px;"
                    />
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding: 0 36px 12px;">
                    <p style="
                      margin: 0;
                      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                      font-size: 11px;
                      font-weight: bold;
                      letter-spacing: 3px;
                      text-transform: uppercase;
                      color: ${C.accent};
                    ">Yoga in the Park Nairobi</p>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding: 0 36px 10px;">
                    <h1 style="
                      margin: 0;
                      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                      font-size: 28px;
                      font-weight: bold;
                      color: ${C.white};
                      letter-spacing: 0.5px;
                      line-height: 1.2;
                    ">${eventTitle}</h1>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding: 0 36px 32px;">
                    <!-- "Your tickets are ready" pill -->
                    <span style="
                      display: inline-block;
                      background-color: rgba(122,204,122,0.18);
                      border: 1px solid ${C.accent};
                      color: ${C.accent};
                      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                      font-size: 11px;
                      font-weight: bold;
                      letter-spacing: 2px;
                      text-transform: uppercase;
                      padding: 6px 18px;
                      border-radius: 20px;
                    ">Your ${ticketWord} are ready</span>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- ═══ BODY ══════════════════════════════════════════════════════ -->
          <tr>
            <td style="background-color: ${C.white}; padding: 40px 36px 32px;">

              <!-- Greeting -->
              <h2 style="
                margin: 0 0 12px 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 20px;
                font-weight: bold;
                color: ${C.dark};
              ">Hello, ${name} 👋</h2>

              <p style="
                margin: 0 0 32px 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 15px;
                line-height: 1.7;
                color: ${C.tan};
              ">
                We are so glad to have you joining us. ${attachNote}
                Simply present the QR code at the entrance and you're all set.
              </p>

              <!-- ── Ticket summary block ── -->
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="
                border: 1px solid ${C.divider};
                border-radius: 12px;
                overflow: hidden;
                margin-bottom: 32px;
              ">
                <!-- Block header -->
                <tr>
                  <td style="
                    background-color: ${C.cream};
                    border-bottom: 1px solid ${C.divider};
                    padding: 12px 20px;
                  ">
                    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                      <tr>
                        <td>
                          <p style="
                            margin: 0;
                            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                            font-size: 10px;
                            font-weight: bold;
                            letter-spacing: 2px;
                            text-transform: uppercase;
                            color: ${C.muted};
                          ">Ticket Summary</p>
                        </td>
                        <td align="right">
                          <span style="
                            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                            font-size: 11px;
                            color: ${C.muted};
                          ">${tickets.length} ${ticketWord}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Ticket rows -->
                <tr>
                  <td style="padding: 0 20px; background-color: ${C.white};">
                    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                      ${ticketRows}
                    </table>
                  </td>
                </tr>

                <!-- Block footer: scan reminder -->
                <tr>
                  <td style="
                    background-color: ${C.cream};
                    border-top: 1px dashed ${C.divider};
                    padding: 14px 20px;
                  ">
                    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                      <tr>
                        <td width="28" style="vertical-align: middle; padding-right: 10px;">
                          <!-- QR icon (inline SVG) -->
                          <svg width="22" height="22" viewBox="0 0 22 22" fill="none"
                               xmlns="http://www.w3.org/2000/svg"
                               style="display:block;">
                            <rect x="1" y="1" width="8" height="8" rx="1.5"
                                  stroke="${C.tan}" stroke-width="1.5" fill="none"/>
                            <rect x="3.5" y="3.5" width="3" height="3"
                                  fill="${C.tan}" rx="0.5"/>
                            <rect x="13" y="1" width="8" height="8" rx="1.5"
                                  stroke="${C.tan}" stroke-width="1.5" fill="none"/>
                            <rect x="15.5" y="3.5" width="3" height="3"
                                  fill="${C.tan}" rx="0.5"/>
                            <rect x="1" y="13" width="8" height="8" rx="1.5"
                                  stroke="${C.tan}" stroke-width="1.5" fill="none"/>
                            <rect x="3.5" y="15.5" width="3" height="3"
                                  fill="${C.tan}" rx="0.5"/>
                            <rect x="13" y="13" width="3" height="3" fill="${C.tan}" rx="0.5"/>
                            <rect x="13" y="17" width="3" height="3" fill="${C.tan}" rx="0.5"/>
                            <rect x="17" y="13" width="3" height="3" fill="${C.tan}" rx="0.5"/>
                            <rect x="17" y="17" width="3" height="3" fill="${C.tan}" rx="0.5"/>
                          </svg>
                        </td>
                        <td style="vertical-align: middle;">
                          <p style="
                            margin: 0;
                            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                            font-size: 12px;
                            color: ${C.tan};
                            line-height: 1.5;
                          ">
                            Open the attached PDF and present the QR code at the entrance.
                            Screenshots work too.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Closing note -->
              <p style="
                margin: 0 0 8px 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 15px;
                color: ${C.tan};
                line-height: 1.6;
              ">
                We look forward to seeing you on the mat. Come with an open heart and leave feeling lighter.
              </p>
              <p style="
                margin: 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 15px;
                line-height: 1.6;
              ">
                <span style="font-weight: bold; color: ${C.dark};">In light and wellness,</span><br/>
                <span style="color: ${C.tan};">The YIPN Team</span>
              </p>

            </td>
          </tr>

          <!-- ═══ FOOTER ════════════════════════════════════════════════════ -->
          <tr>
            <td style="
              background-color: ${C.espresso};
              padding: 28px 36px;
              text-align: center;
            ">
              <!-- rule -->
              <div style="height: 1px; background-color: rgba(122,204,122,0.3); margin-bottom: 20px;"></div>

              <p style="
                margin: 0 0 6px 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 13px;
                font-weight: bold;
                color: ${C.accent};
                letter-spacing: 1px;
              ">Yoga in the Park Nairobi</p>

              <p style="
                margin: 0 0 16px 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 12px;
                color: rgba(155,122,92,0.8);
                line-height: 1.6;
              ">Nairobi, Kenya</p>

              <p style="
                margin: 0;
                font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
                font-size: 11px;
                color: rgba(155,122,92,0.55);
              ">
                &copy; ${year} Yoga in the Park Nairobi. All rights reserved.<br/>
                You received this email because you purchased a ticket on our platform.
              </p>
            </td>
          </tr>

        </table>
        <!-- /Email card -->

      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

// ─── Exported mailer ──────────────────────────────────────────────────────────
export async function sendTicketEmail({
  to,
  name,
  tickets,
  pdfBuffers,
}: {
  to: string;
  name: string;
  tickets: any[];
  pdfBuffers: Buffer[];
}) {
  if (!hasSmtpConfig()) {
    console.warn(`[Tickets] SMTP not configured. Email to ${to} skipped.`);
    return { success: true, mocked: true };
  }

  const appUrl     = (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/$/, '');
  const eventTitle = tickets[0]?.eventTitle || 'Yoga in the Park';
  const year       = new Date().getFullYear();

  const htmlContent = buildHtml({ appUrl, name, tickets, eventTitle, year });

  const attachments = tickets.map((t: any, idx: number) => ({
    filename: `Ticket-${t.ticketId}.pdf`,
    content:  pdfBuffers[idx],
    contentType: 'application/pdf',
  }));

  return await transporter.sendMail({
    from:        `"Yoga in the Park Nairobi" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject:     `Your ${tickets.length === 1 ? 'ticket' : 'tickets'} for ${eventTitle} ✓`,
    html:        htmlContent,
    attachments,
  });
}
