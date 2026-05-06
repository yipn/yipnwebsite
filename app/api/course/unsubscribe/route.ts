import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get('email');

  if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

  try {
    const db = getAdminDb();
    const subRef = db.collection('subscribers').doc(email.toLowerCase());
    
    await subRef.update({
      courseStatus: 'unsubscribed',
      status: 'unsubscribed',
      updatedAt: FieldValue.serverTimestamp()
    });

    // Redirect to a confirmation page on the frontend
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || '';
    return NextResponse.redirect(`${baseUrl}/unsubscribe/success`);
  } catch (err: any) {
    console.error('Unsubscribe error:', err);
    return NextResponse.json({ error: 'Failed to unsubscribe' }, { status: 500 });
  }
}
