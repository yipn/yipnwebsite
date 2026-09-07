import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

/** Safely convert Firestore Timestamp | string | Date | undefined → ISO string | null */
function safeTimestamp(val: any): string | null {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate().toISOString();
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string') return val;
  return null;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getAdminDb();
    
    const snapshot = await db.collection('tickets').where('eventId', '==', id).get();
    
    const items = snapshot.docs.map((doc: any) => {
      const d = doc.data();
      return {
        id: doc.id,
        ...d,
        createdAt: safeTimestamp(d.createdAt),
        checkedInAt: safeTimestamp(d.checkedInAt),
      };
    });
    
    // Sort by created date descending
    items.sort((a: any, b: any) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return timeB - timeA;
    });

    return NextResponse.json({ items });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
