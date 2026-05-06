'use server';

import { getAdminFromCookies } from '@/lib/admin/auth';
import { getAdminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';

export async function toggleTicketCheckIn(ticketId: string, eventId: string) {
  const admin = await getAdminFromCookies();
  if (!admin) throw new Error('Unauthorized');

  const db = getAdminDb();
  const ticketRef = db.collection('tickets').doc(ticketId);
  const ticketDoc = await ticketRef.get();

  if (!ticketDoc.exists) throw new Error('Ticket not found');
  
  const isCheckedIn = ticketDoc.data()?.isCheckedIn || false;

  await ticketRef.update({
    isCheckedIn: !isCheckedIn,
    checkedInAt: !isCheckedIn ? FieldValue.serverTimestamp() : null,
    updatedAt: FieldValue.serverTimestamp()
  });

  revalidatePath(`/admin/events/${eventId}`);
  return { success: true, isCheckedIn: !isCheckedIn };
}
