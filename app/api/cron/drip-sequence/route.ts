import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { Resend } from 'resend';
import { getAdminDb } from '@/lib/firebase/admin';
import { sendNewsletterEmail } from '@/lib/email';

export async function GET(request: Request) {
  // Security check to ensure only authorized callers or Vercel Cron can trigger this route
  if (process.env.CRON_SECRET) {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new NextResponse('Unauthorized', { status: 401 });
    }
  }

  try {
    const db = getAdminDb();
    const now = new Date();
    // 20 hours cooldown
    const cooldownTime = new Date(now.getTime() - (20 * 60 * 60 * 1000));

    // 1. Fetch active subscribers who haven't completed day 5
    const snapshot = await db.collection('subscribers')
      .where('status', '==', 'active')
      .get();

    if (snapshot.empty) {
      return NextResponse.json({ message: 'No active subscribers to process.' });
    }

    const eligibleDocs = snapshot.docs.filter((doc) => {
      const data = doc.data();
      const currentDay = typeof data.currentDay === 'number' ? data.currentDay : 1;
      const lastSent = data.lastSentAt?.toDate ? data.lastSentAt.toDate() : (data.lastEmailSent?.toDate ? data.lastEmailSent.toDate() : new Date(0));
      return currentDay < 5 && lastSent < cooldownTime;
    }).slice(0, 50);

    if (eligibleDocs.length === 0) {
      return NextResponse.json({ message: 'No subscribers due for drip emails at this time.' });
    }

    let processedCount = 0;

    for (const doc of eligibleDocs) {
      const data = doc.data();
      const currentDay = typeof data.currentDay === 'number' ? data.currentDay : 1;
      const nextDay = currentDay + 1;
      const email = data.email || doc.id;

      // 2. Fetch template or default
      const templateDoc = await db.collection('course_templates').doc(`day-${nextDay}`).get();
      const template = templateDoc.exists ? templateDoc.data() : null;

      const subject = template?.subject || `Day ${nextDay}/5: Daily Wellness Practice 🌿`;
      let html = template?.htmlContent || `<p>Welcome to Day ${nextDay} of your Yoga in the Park 5-day wellness journey.</p>`;
      
      if (template?.links && Array.isArray(template.links)) {
        html += '<div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">';
        template.links.forEach((link: any) => {
          html += `<p><a href="${link.url}" style="color: #66371B; font-weight: bold; text-decoration: underline;">${link.label}</a></p>`;
        });
        html += '</div>';
      }

      // 3. Send email via Resend or SMTP fallback
      try {
        if (process.env.RESEND_API_KEY) {
          const resend = new Resend(process.env.RESEND_API_KEY);
          await resend.emails.send({
            from: 'Yoga in the Park Nairobi <wellness@yogaintheparknairobi.com>',
            to: email,
            subject,
            html,
          });
        } else {
          await sendNewsletterEmail({
            to: email,
            subject,
            content: html,
          });
        }

        const isCompleted = nextDay >= 5;
        await doc.ref.update({
          currentDay: nextDay,
          status: 'active',
          courseStatus: isCompleted ? 'completed' : 'active',
          lastSentAt: FieldValue.serverTimestamp(),
          lastEmailSent: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });

        processedCount++;
      } catch (sendErr) {
        console.error(`Failed to send drip email to ${email}:`, sendErr);
      }
    }

    return NextResponse.json({ 
      success: true, 
      processedCount 
    });

  } catch (error) {
    console.error('Error processing drip sequence:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

