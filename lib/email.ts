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
}: {
  to: string;
  subject: string;
  content: string;
}) {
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
        ${content.replace(/\n/g, '<br/>')}
      </div>

      <div style="background-color: #F7F1E1; padding: 20px; text-align: center; color: #9B7A5C; font-size: 11px;">
        <p style="margin: 0 0 8px 0;">&copy; ${new Date().getFullYear()} Yoga in the Park Nairobi</p>
        <p style="margin: 0;">
          Sent with love from Nairobi. <a href="${unsubscribeUrl}" style="color: #9B7A5C;">Unsubscribe</a>
        </p>
      </div>
    </div>
  `;

  return await transporter.sendMail({
    from: `"Yoga in the Park" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: subject,
    html: htmlContent,
    headers: {
      'List-Unsubscribe': `<${process.env.NEXT_PUBLIC_APP_URL}/api/newsletter/unsubscribe?email=${encodeURIComponent(to)}>`
    }
  });
}

export async function sendContactAutoResponder(to: string, name: string) {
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
    console.warn(`[Newsletter] SMTP not configured. Ticket email to ${to} skipped.`);
    return { success: true, mocked: true };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || '';
  const htmlContent = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E8DCC8; border-radius: 16px; overflow: hidden; background-color: #F7F1E1;">
      
      <!-- Header -->
      <div style="background-color: #66371B; color: #FFFFFF; padding: 40px 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 26px; letter-spacing: 2px; text-transform: uppercase;">Yoga in the Park</h1>
        <p style="margin: 12px 0 0 0; font-size: 14px; letter-spacing: 1px; color: #E8DCC8;">YOUR EVENT TICKETS</p>
      </div>
      
      <!-- Body -->
      <div style="padding: 40px 32px; color: #66371B; background-color: #FFFFFF;">
        <h2 style="margin-top: 0; font-size: 20px;">Hello ${name},</h2>
        <p style="font-size: 16px; line-height: 1.6; color: #8A6240;">We are thrilled to have you join us. Your tickets have been successfully generated and are attached to this email as PDFs.</p>
        
        <div style="background-color: #F7F1E1; border-left: 4px solid #8A6240; border-radius: 8px; padding: 24px; margin: 32px 0;">
          <p style="margin: 0 0 16px 0; font-size: 12px; font-weight: bold; color: #9B7A5C; letter-spacing: 1.5px; text-transform: uppercase;">Ticket Summary</p>
          ${tickets.map(t => `
            <div style="margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #E8DCC8;">
              <p style="margin: 0 0 4px 0; font-size: 16px; font-weight: bold; color: #66371B;">${t.attendeeName}</p>
              <p style="margin: 0; font-size: 13px; color: #8A6240; font-family: monospace;">TICKET ID: ${t.ticketId}</p>
            </div>
          `).join('')}
        </div>

        <p style="font-size: 15px; line-height: 1.6; color: #8A6240;">Please present the attached PDF(s) on your mobile device at the entrance. You can also download them directly from your booking confirmation page.</p>
        
        <div style="margin-top: 40px;">
          <p style="margin: 0; font-size: 15px; font-weight: bold; color: #66371B;">In light and wellness,</p>
          <p style="margin: 4px 0 0 0; font-size: 15px; color: #8A6240;">The YIPN Team</p>
        </div>
      </div>
      
      <!-- Footer -->
      <div style="background-color: #F7F1E1; padding: 24px; text-align: center; border-top: 1px solid #E8DCC8;">
        <p style="margin: 0; color: #9B7A5C; font-size: 12px; font-weight: bold;">&copy; ${new Date().getFullYear()} Yoga in the Park Nairobi</p>
        <p style="margin: 8px 0 0 0; color: #9B7A5C; font-size: 12px;">Nairobi, Kenya</p>
      </div>
    </div>
  `;

  const attachments = tickets.map((t, idx) => ({
    filename: `Ticket-${t.ticketId}.pdf`,
    content: pdfBuffers[idx],
  }));

  return await transporter.sendMail({
    from: `"Yoga in the Park" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: `Your Tickets for ${tickets[0]?.eventTitle || 'Yoga in the Park'}`,
    html: htmlContent,
    attachments,
  });
}
