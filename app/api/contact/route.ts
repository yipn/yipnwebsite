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

    // 3. Save to Firestore instead of sending emails
    try {
      const { getAdminDb } = await import('@/lib/firebase/admin');
      const db = getAdminDb();
      await db.collection('contacted').add({
        name,
        email,
        subject,
        message,
        timestamp: new Date(),
        status: 'unread'
      });
    } catch (dbError) {
      console.error('[Contact] Failed to save to database:', dbError);
      return NextResponse.json({ error: 'Failed to save message.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Message sent successfully!' });

  } catch (error) {
    console.error('[Contact] API Error:', error);
    return NextResponse.json({ error: 'Failed to process request.' }, { status: 500 });
  }
}
