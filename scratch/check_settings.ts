import { getAdminDb } from '../lib/firebase/admin';

async function check() {
  const db = getAdminDb();
  const doc = await db.collection('siteSettings').doc('home').get();
  if (doc.exists) {
    console.log('Home Settings:', JSON.stringify(doc.data(), null, 2));
  } else {
    console.log('Home Settings document not found');
  }
}

check().catch(console.error);
