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

    // 3. Fetch Day 1 Template
    const templateDoc = await db.collection('course_templates').doc('day-1').get();
    
    if (!templateDoc.exists) {
      // Diagnostic: check if collection has ANYTHING
      const allTemplates = await db.collection('course_templates').limit(5).get();
      const existingIds = allTemplates.docs.map(d => d.id);
      
      console.error(`[Course Signup] Template "day-1" missing. Found IDs: ${existingIds.join(', ')}`);
      
      return NextResponse.json({ 
        error: 'Course content not initialized. Please run /api/course/seed',
        debug: {
          searchingFor: 'day-1',
          foundInCollection: existingIds,
          collection: 'course_templates',
          tip: 'Visit /api/course/seed in your browser and wait for "success": true.'
        }
      }, { status: 500 });
    }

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
