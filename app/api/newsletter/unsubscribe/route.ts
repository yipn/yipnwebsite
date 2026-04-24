import { NextRequest, NextResponse } from 'next/server';
import { unsubscribe } from '@/lib/newsletter';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ message: 'Email is required' }, { status: 400 });

    await unsubscribe(email);
    return NextResponse.json({ message: 'You have been unsubscribed successfully.' });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    return NextResponse.json({ message: 'Failed to unsubscribe.' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');
    if (!email) return NextResponse.json({ message: 'Email is required' }, { status: 400 });

    await unsubscribe(email);
    return NextResponse.redirect(`${new URL(req.url).origin}/unsubscribe?success=true`);
  } catch (error) {
    return NextResponse.redirect(`${new URL(req.url).origin}/unsubscribe?error=true`);
  }
}
