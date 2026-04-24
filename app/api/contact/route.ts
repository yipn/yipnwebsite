import { NextRequest, NextResponse } from 'next/server';
import { sendContactAutoResponder, sendContactNotification } from '@/lib/email';

/**
 * Handles contact form submissions.
 * Includes a Honeypot check for spam protection.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, subject, message, website } = body;

    // 1. Honeypot check - 'website' is a hidden field for bots
    if (website) {
      console.warn('[Contact] Honeypot triggered. Bot submission rejected.');
      return NextResponse.json({ message: 'Submission successful' }, { status: 200 }); // "Fake" success to fool bots
    }

    // 2. Validation
    if (!name || !email || !subject || !message) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    if (!email.includes('@')) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
    }

    // 3. Send Emails
    // A. Notify Admin
    try {
      await sendContactNotification({ name, email, subject, message });
    } catch (adminError) {
      console.error('[Contact] Admin notification failed:', adminError);
      // We don't fail the whole request yet, just log it.
    }

    // B. Send Auto-Responder to User
    try {
      await sendContactAutoResponder(email, name);
    } catch (userError) {
      console.error('[Contact] Auto-responder failed:', userError);
    }

    return NextResponse.json({ success: true, message: 'Message sent successfully!' });

  } catch (error) {
    console.error('[Contact] API Error:', error);
    return NextResponse.json({ error: 'Failed to process request.' }, { status: 500 });
  }
}
