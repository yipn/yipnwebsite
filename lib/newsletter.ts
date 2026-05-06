import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { clientDb } from './firebase/firestore';

export interface Subscriber {
  id?: string;
  email: string;
  subscribedAt: any;
  status: 'active' | 'unsubscribed';
}

export interface NewsletterHistory {
  id?: string;
  subject: string;
  content: string;
  sentAt: any;
  recipientCount: number;
}

const SUBSCRIBERS_COL = 'subscribers';
const HISTORY_COL = 'newsletter_history';

/**
 * Adds a new subscriber if they don't already exist or are currently unsubscribed.
 */
export async function addSubscriber(email: string) {
  const q = query(collection(clientDb, SUBSCRIBERS_COL), where('email', '==', email.toLowerCase()));
  const snapshot = await getDocs(q);

  if (!snapshot.empty) {
    const existingDoc = snapshot.docs[0];
    if (existingDoc) {
      const data = existingDoc.data() as Subscriber;
      
      if (data.status === 'active') {
        throw new Error('This email is already subscribed.');
      } else {
        // Re-activate
        await deleteDoc(doc(clientDb, SUBSCRIBERS_COL, existingDoc.id));
      }
    }
  }

  return await addDoc(collection(clientDb, SUBSCRIBERS_COL), {
    email: email.toLowerCase(),
    subscribedAt: serverTimestamp(),
    status: 'active'
  });
}

/**
 * Unsubscribes an email by removing them from the collection or marking them.
 * Removing is simpler for privacy.
 */
export async function unsubscribe(email: string) {
  const q = query(collection(clientDb, SUBSCRIBERS_COL), where('email', '==', email.toLowerCase()));
  const snapshot = await getDocs(q);

  const deletions = snapshot.docs.map(d => deleteDoc(doc(clientDb, SUBSCRIBERS_COL, d.id)));
  await Promise.all(deletions);
  return { success: true, count: snapshot.size };
}

/**
 * Fetches all active subscribers.
 */
export async function getAllSubscribers() {
  const q = query(collection(clientDb, SUBSCRIBERS_COL), where('status', '==', 'active'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Subscriber));
}

/**
 * Logs a sent newsletter to history.
 */
export async function logNewsletter(subject: string, content: string, recipientCount: number) {
  return await addDoc(collection(clientDb, HISTORY_COL), {
    subject,
    content,
    recipientCount,
    sentAt: serverTimestamp()
  });
}

/**
 * Fetches newsletter history.
 */
export async function getNewsletterHistory(max = 20) {
  const q = query(collection(clientDb, HISTORY_COL), orderBy('sentAt', 'desc'), limit(max));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as NewsletterHistory));
}
