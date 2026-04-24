import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { sendNewsletterEmail } from '@/lib/email';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  
  try {
    const { subject, content } = await req.json();

    if (!subject || !content) {
      return NextResponse.json({ error: 'Subject and content are required.' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    
    // Fetch active subscribers
    // Robust query: If status is 'active' OR if status field is missing (for older records)
    const snapshot = await adminDb.collection('subscribers').get();
    
    const activeSubscribers = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as any))
      .filter(s => s.status === 'active' || !s.status);
    
    if (activeSubscribers.length === 0) {
      return NextResponse.json({ error: 'No active subscribers found.' }, { status: 400 });
    }

    const recipientEmails = activeSubscribers.map(s => s.email).filter(Boolean);
    
    console.log(`[Newsletter] Found ${recipientEmails.length} recipients out of ${snapshot.size} total records.`);
    
    // In a production app with many subscribers, you'd use a queue or background job.
    // For now, we'll send them one by one.
    let successCount = 0;
    let failCount = 0;

    for (const email of recipientEmails) {
      try {
        await sendNewsletterEmail({ to: email, subject, content });
        successCount++;
      } catch (err) {
        console.error(`Failed to send newsletter to ${email}:`, err);
        failCount++;
      }
    }

    // Log to history
    await adminDb.collection('newsletter_history').add({
      subject,
      content,
      recipientCount: successCount,
      sentAt: FieldValue.serverTimestamp(),
      failCount
    });

    return NextResponse.json({ 
      success: true, 
      sent: successCount, 
      failed: failCount 
    });

  } catch (error: any) {
    console.error('Admin newsletter send error:', error);
    return NextResponse.json({ error: error.message || 'Failed to send newsletter.' }, { status: 500 });
  }
}
