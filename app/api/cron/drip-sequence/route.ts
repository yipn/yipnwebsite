import { NextResponse } from 'next/server';
import * as admin from 'firebase-admin';
import { Resend } from 'resend';
import { getAdminDb } from '@/lib/firebase/admin';

const resend = new Resend(process.env.RESEND_API_KEY);
const db = getAdminDb();

export async function GET(request: Request) {
  // Security check to ensure only Vercel can trigger this route
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    // 1. Fetch all active subscribers who haven't finished the course
    const subscribersRef = db.collection('email_subscribers');
    const snapshot = await subscribersRef
      .where('status', '==', 'active')
      .where('currentDay', '<', 5)
      .get();

    if (snapshot.empty) {
      return NextResponse.json({ message: 'No active subscribers to process.' });
    }

    const batch = db.batch();
    const emailPromises: Promise<any>[] = [];

    // 2. Process each subscriber
    snapshot.forEach((doc) => {
      const data = doc.data();
      const nextDay = data.currentDay + 1;

      // Queue the email to send via Resend
      emailPromises.push(
        resend.emails.send({
          from: 'Yoga in the Park Nairobi <wellness@yogaintheparknairobi.com>',
          to: data.email,
          subject: `Day ${nextDay}: Your Daily Wellness Reset`,
          html: `<p>This is the content for Day ${nextDay} of your journey.</p>`, // Replace with your actual HTML templates
        })
      );

      // Update Firestore document in the batch
      const status = nextDay === 5 ? 'completed' : 'active';
      batch.update(doc.ref, {
        currentDay: nextDay,
        status: status,
        lastSentAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    // 3. Execute all emails and database updates concurrently
    await Promise.all(emailPromises);
    await batch.commit();

    return NextResponse.json({ 
      success: true, 
      processedCount: snapshot.size 
    });

  } catch (error) {
    console.error('Error processing drip sequence:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
