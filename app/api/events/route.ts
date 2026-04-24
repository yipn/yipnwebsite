import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

export const revalidate = 60; // Globally cache API response on Vercel Edge Network for 60 seconds

export async function GET() {
  try {
    const db = getAdminDb();
    // Fetch events showing only those that haven't ended or are upcoming
    // and are marked as active/published.
    const snapshot = await db.collection('events').where('isActive', '==', true).get();
    
    let items = snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
    }));

    // Sort ascending by date purely in memory to bypass composite index requirements
    items.sort((a: any, b: any) => {
      const timeA = new Date(a.date || 0).getTime();
      const timeB = new Date(b.date || 0).getTime();
      return timeA - timeB;
    });
    
    return NextResponse.json({ items });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
