import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { sendNewsletterEmail } from '@/lib/email';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

    const db = getAdminDb();
    
    // 1. Check if already subscribed
    const subRef = db.collection('subscribers').doc(email.toLowerCase());
    const subDoc = await subRef.get();

    if (subDoc.exists && subDoc.data()?.courseStatus === 'active') {
      return NextResponse.json({ message: 'Already subscribed to the course.' });
    }

    // 2. Add/Update subscriber
    const now = FieldValue.serverTimestamp();
    const subscriberData = {
      email: email.toLowerCase(),
      currentDay: 1,
      courseStatus: 'active',
      status: 'active', // For general newsletter
      lastEmailSent: now,
      dateJoined: new Date().toISOString(),
      timestamp: now,
      subscribedAt: now,
    };

    await subRef.set(subscriberData, { merge: true });

    // 3. Fetch Day 1 Template (with built-in fallback)
    const templateDoc = await db.collection('course_templates').doc('day-1').get();

    const DEFAULT_DAY1_TEMPLATE = {
      subject: "Day 1/5: Your first breath of fresh air 🌿",
      htmlContent: `
        <div style="font-family: 'Georgia', serif; color: #333; line-height: 1.8;">
          <h2 style="color: #66371B;">Welcome to Your 5-Day Wellness Journey 🌿</h2>
          <p>Congratulations on taking the first step! Today we begin with <strong>conscious breathing</strong> — the foundation of every yoga practice.</p>
          <h3 style="color: #66371B;">Today's Practice: 4-7-8 Breathing</h3>
          <ol>
            <li>Find a comfortable seated position outdoors if possible.</li>
            <li>Inhale through your nose for <strong>4 counts</strong>.</li>
            <li>Hold your breath for <strong>7 counts</strong>.</li>
            <li>Exhale slowly through your mouth for <strong>8 counts</strong>.</li>
            <li>Repeat 4 times.</li>
          </ol>
          <p>This simple technique activates your parasympathetic nervous system and reduces stress.</p>
          <p style="margin-top: 24px; color: #888; font-size: 14px;">Tomorrow: we'll explore gentle morning stretches. See you then! 🧘‍♀️</p>
        </div>
      `,
      links: [] as { url: string; label: string }[],
    };

    const template = templateDoc.exists ? templateDoc.data() : DEFAULT_DAY1_TEMPLATE;

    if (!templateDoc.exists) {
      console.warn('[Course Signup] Using built-in Day 1 fallback template. Seed course_templates for custom content.');
    }
    
    // Build full HTML with links
    let fullContent = template?.htmlContent || DEFAULT_DAY1_TEMPLATE.htmlContent;
    if (template?.links && template.links.length > 0) {
      fullContent += '<div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">';
      template.links.forEach((link: any) => {
        fullContent += `<p><a href="${link.url}" style="color: #66371B; font-weight: bold; text-decoration: underline;">${link.label}</a></p>`;
      });
      fullContent += '</div>';
    }

    // 4. Send Email
    console.log(`[Course Signup] Dispatching Day 1 email to: ${email}`);
    const emailRes = await sendNewsletterEmail({
      to: email,
      subject: template?.subject || "Day 1/5: Your first breath of fresh air 🌿",
      content: fullContent,
    }) as any;

    if (emailRes.mocked) {
      console.warn(`[Course Signup] Email to ${email} was MOCKED (SMTP not configured)`);
    }

    return NextResponse.json({ 
      success: true, 
      message: emailRes.mocked ? 'Signup successful (Mock Mode)' : 'Day 1 is in your inbox!' 
    });
  } catch (err: any) {
    console.error('Course signup error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
