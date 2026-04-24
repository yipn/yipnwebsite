import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { Timestamp } from 'firebase-admin/firestore';

/**
 * Testimonials API
 * GET: Fetch approved testimonials
 * POST: Submit a new testimonial
 */

export async function GET() {
  try {
    let db;
    try {
      db = getAdminDb();
    } catch (e) {
      console.warn('Firestore Admin not initialized');
      return NextResponse.json({ error: 'Firestore Admin not initialized' }, { status: 500 });
    }

    // Simplified query to diagnose why data isn't showing
    // Fetching everything without filters to see if documents exist
    const snapshot = await db.collection('testimonials').get();

    const testimonials = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json(testimonials);
  } catch (error: any) {
    console.error('Error fetching testimonials:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, role, rating, content, image } = body;

    if (!name || rating === undefined || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    let db;
    try {
      db = getAdminDb();
    } catch (e) {
      return NextResponse.json({ error: 'Database connection failed' }, { status: 500 });
    }

    const docRef = await db.collection('testimonials').add({
      name,
      role: role || 'Yoga Enthusiast',
      rating: Number(rating),
      content,
      image: image || null,
      approved: true, // Auto-approve
      createdAt: Timestamp.now(),
    });

    return NextResponse.json({ id: docRef.id }, { status: 201 });
  } catch (error: any) {
    console.error('Error submitting testimonial:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
