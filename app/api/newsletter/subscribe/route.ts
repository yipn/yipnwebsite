import { NextResponse } from 'next/server';
import * as admin from 'firebase-admin';
import { Resend } from 'resend';
import { getAdminDb } from '@/lib/firebase/admin';

const resend = new Resend(process.env.RESEND_API_KEY);
const db = getAdminDb(); // Uses existing project initialization

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ message: 'Invalid email address' }, { status: 400 });
    }

    // 1. Send Day 1 Email Immediately
    await resend.emails.send({
      from: 'Yoga in the Park Nairobi <wellness@yogaintheparknairobi.com>',
      to: email,
      subject: 'Day 1: Welcome to Your 5-Day Reset',
      html: '<p>Welcome! Here is your Day 1 lesson...</p>',
    });

    // 2. Save User State to Firestore
    const subscriberRef = db.collection('email_subscribers').doc(email);
    await subscriberRef.set({
      email: email,
      status: 'active',
      currentDay: 1,
      subscribedAt: admin.firestore.FieldValue.serverTimestamp(),
      lastSentAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true }); // Merge ensures we don't crash if they try to sign up twice

    return NextResponse.json({ message: 'Subscribed successfully! Check your inbox ✨' });
    
  } catch (error) {
    console.error('Subscription error:', error);
    return NextResponse.json({ message: 'Failed to subscribe. Please try again.' }, { status: 500 });
  }
}

