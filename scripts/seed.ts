import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

async function run() {
  console.log('Seeding sample data...');

  const adminEmail = 'admin@greendrop.com';
  const password = 'Test@123';

  // Create admin user if missing
  let userRecord;
  try {
    userRecord = await admin.auth().getUserByEmail(adminEmail);
    console.log('Admin user already exists:', userRecord.uid);
  } catch (e) {
    userRecord = await admin.auth().createUser({ email: adminEmail, password });
    console.log('Created admin user:', userRecord.uid);
  }

  // Set custom claim
  await admin.auth().setCustomUserClaims(userRecord.uid, { admin: true });
  await db.collection('users').doc(userRecord.uid).set({
    uid: userRecord.uid,
    email: adminEmail,
    role: 'admin',
    status: 'verified',
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });

  // Create sample shop
  const shopRef = db.collection('shops').doc('sample-shop');
  await shopRef.set({
    id: 'sample-shop',
    ownerUid: userRecord.uid,
    name: 'Sample Shop',
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });

  // Create sample product
  const prodRef = db.collection('products').doc();
  await prodRef.set({
    id: prodRef.id,
    shopId: 'sample-shop',
    name: 'Sample product',
    price: 1000,
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });

  console.log('Seed complete.');
}

run().catch((err) => { console.error(err); process.exit(1); });
