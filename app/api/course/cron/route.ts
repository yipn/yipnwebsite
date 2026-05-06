import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { sendNewsletterEmail } from '@/lib/email';
import { FieldValue } from 'firebase-admin/firestore';

export async function GET(req: Request) {
  // Verify Cron Secret (Optional but recommended for Vercel Cron)
  // const authHeader = req.headers.get('authorization');
  // if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
  //   return new Response('Unauthorized', { status: 401 });
  // }

  try {
    const db = getAdminDb();
    const now = new Date();
    // 23 hours ago
    const yesterday = new Date(now.getTime() - (23 * 60 * 60 * 1000));

    // 1. Find active subscribers
    const snapshot = await db.collection('subscribers')
      .where('courseStatus', '==', 'active')
      .get();

    if (snapshot.empty) {
      return NextResponse.json({ message: 'No subscribers due for drip emails.' });
    }

    // Filter in-memory to avoid composite index requirement
    const eligibleSubscribers = snapshot.docs.filter(doc => {
      const sub = doc.data();
      const lastSent = sub.lastEmailSent?.toDate ? sub.lastEmailSent.toDate() : new Date(sub.lastEmailSent || 0);
      return sub.currentDay < 5 && lastSent < yesterday;
    }).slice(0, 50);

    if (eligibleSubscribers.length === 0) {
      return NextResponse.json({ message: 'No subscribers due for drip emails.' });
    }

    let processed = 0;

    for (const doc of eligibleSubscribers) {
      const sub = doc.data();
      const nextDay = sub.currentDay + 1;
      const email = doc.id;

      // 2. Fetch Next Day Template
      const templateDoc = await db.collection('course_templates').doc(`day-${nextDay}`).get();
      if (!templateDoc.exists) continue;

      const template = templateDoc.data();
      
      // Build full HTML with links
      let fullContent = template?.htmlContent || '';
      if (template?.links && template.links.length > 0) {
        fullContent += '<div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">';
        template.links.forEach((link: any) => {
          fullContent += `<p><a href="${link.url}" style="color: #66371B; font-weight: bold; text-decoration: underline;">${link.label}</a></p>`;
        });
        fullContent += '</div>';
      }

      // 3. Send Email
      try {
        await sendNewsletterEmail({
          to: email,
          subject: template?.subject || `Day ${nextDay}/5 | Yoga in the Park`,
          content: fullContent,
        });

        // 4. Update Subscriber State
        await doc.ref.update({
          currentDay: nextDay,
          lastEmailSent: FieldValue.serverTimestamp(),
          courseStatus: nextDay >= 5 ? 'completed' : 'active',
          updatedAt: FieldValue.serverTimestamp()
        });

        processed++;
      } catch (err) {
        console.error(`Failed to send drip email to ${email}:`, err);
      }
    }

    return NextResponse.json({ 
      success: true, 
      processed,
      message: `Sent ${processed} drip emails.`
    });

  } catch (error: any) {
    console.error('Course Cron error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
