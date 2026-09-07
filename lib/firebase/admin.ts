import { getApps, initializeApp, cert, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

function getPrivateKey(): string | undefined {
  const rawKey = process.env.FIREBASE_PRIVATE_KEY || process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!rawKey) return undefined;
  
  // Clean surrounding quotes (from Vercel or .env copy-paste) and unescape \n
  const cleaned = rawKey.trim().replace(/^["']|["']$/g, '');
  return cleaned.replace(/\\n/g, '\n');
}

let cachedApp: App | null = null;

function initAdminApp(): App {
  if (cachedApp) return cachedApp;

  const existing = getApps()[0];
  if (existing) {
    cachedApp = existing;
    return existing;
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail =
    process.env.FIREBASE_CLIENT_EMAIL ||
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = getPrivateKey();
  const rawBucket =
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const normalizedBucket = rawBucket?.replace(/^gs:\/\//, '').trim();
  const storageBucket = normalizedBucket || (projectId ? `${projectId}.appspot.com` : undefined);

  if (!projectId || !clientEmail || !privateKey) {
    const missing: string[] = [];
    if (!projectId) missing.push('PROJECT_ID (FIREBASE_PROJECT_ID or FIREBASE_ADMIN_PROJECT_ID)');
    if (!clientEmail) missing.push('CLIENT_EMAIL (FIREBASE_CLIENT_EMAIL or FIREBASE_ADMIN_CLIENT_EMAIL)');
    if (!privateKey) missing.push('PRIVATE_KEY (FIREBASE_PRIVATE_KEY or FIREBASE_ADMIN_PRIVATE_KEY)');
    throw new Error(`Missing Firebase Admin credentials in environment variables: ${missing.join(', ')}`);
  }

  cachedApp = initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
    ...(storageBucket ? { storageBucket } : {}),
  });

  return cachedApp;
}

export function getAdminAuth() {
  return getAuth(initAdminApp());
}

export function getAdminDb() {
  return getFirestore(initAdminApp());
}

export function getAdminStorage() {
  return getStorage(initAdminApp());
}

