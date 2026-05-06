const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const path = require('path');
const fs = require('fs');

// Try to find service account
const serviceAccountPath = path.join(process.cwd(), 'service-account.json');
if (!fs.existsSync(serviceAccountPath)) {
  console.log('No service account found at', serviceAccountPath);
  process.exit(1);
}

const serviceAccount = require(serviceAccountPath);

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();

async function run() {
  const snap = await db.collection('events').get();
  const types = new Set();
  snap.docs.forEach(doc => {
    types.add(doc.data().type);
  });
  console.log('Unique Event Types:', Array.from(types));
}

run().catch(console.error);
