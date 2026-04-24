import { NextRequest, NextResponse } from 'next/server';
import { addSubscriber } from '@/lib/newsletter';
import { sendWelcomeEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ message: 'Invalid email address.' }, { status: 400 });
    }

    try {
      await addSubscriber(email);
    } catch (error: any) {
      if (error.message === 'This email is already subscribed.') {
        return NextResponse.json({ message: error.message }, { status: 400 });
      }
      throw error;
    }

    // Try to send welcome email, but don't fail the subscription if it fails
    try {
      await sendWelcomeEmail(email);
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError);
    }

    return NextResponse.json({ message: 'Subscribed successfully! Check your inbox ✨' });
  } catch (error: any) {
    console.error('Newsletter subscription error:', error);
    return NextResponse.json({ message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
