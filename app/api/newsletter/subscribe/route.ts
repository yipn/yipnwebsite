import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { Resend } from 'resend';
import { getAdminDb } from '@/lib/firebase/admin';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ message: 'Invalid email address' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const db = getAdminDb();

    // 1. Send Day 1 Email (if Resend configured)
    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from: 'Yoga in the Park Nairobi <wellness@yogaintheparknairobi.com>',
          to: normalizedEmail,
          subject: 'Day 1: Welcome to Your 5-Day Reset',
          html: '<p>Welcome to Yoga in the Park! Here is your Day 1 wellness lesson. See you on the mat.</p>',
        });
      } catch (emailErr) {
        console.warn('Resend email dispatch error:', emailErr);
      }
    }

    // 2. Save User State to Firestore
    const subscriberRef = db.collection('subscribers').doc(normalizedEmail);
    await subscriberRef.set({
      email: normalizedEmail,
      status: 'active',
      currentDay: 1,
      subscribedAt: FieldValue.serverTimestamp(),
      lastSentAt: FieldValue.serverTimestamp(),
    }, { merge: true });

    return NextResponse.json({ message: 'Subscribed successfully! Check your inbox ✨' });
  } catch (error) {
    console.error('Subscription error:', error);
    return NextResponse.json({ message: 'Failed to subscribe. Please try again.' }, { status: 500 });
  }
}


