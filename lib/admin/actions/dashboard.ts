'use server';

import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { getDashboardPayments } from './payments';

export async function getDashboardStats() {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();

  const [
    blogsSnap,
    gallerySnap,
    productsSnap,
    newsletterSnap,
    revenueData,
    ticketsSnap,
    registrationsSnap
  ] = await Promise.all([
    db.collection('blog_posts').get(),
    db.collection('gallery_editions').get(),
    db.collection('products').get(),
    db.collection('newsletter_subscribers').get(),
    getDashboardPayments(),
    db.collection('tickets').get(),
    db.collection('class_registrations').get()
  ]);

  let imagesCount = 0;
  gallerySnap.docs.forEach((doc: any) => {
    imagesCount += (doc.data().images?.length || 0);
  });

  return {
    blogs: blogsSnap.size,
    editions: gallerySnap.size,
    gallery: imagesCount,
    products: productsSnap.size,
    subscribers: newsletterSnap.size,
    revenue: revenueData,
    totalTickets: ticketsSnap.size,
    totalRegistrations: registrationsSnap.size
  };
}
