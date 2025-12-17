import * as admin from 'firebase-admin';

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();

async function seed() {
  console.log('Seeding extended sample data...');

  // create sample shops
  const shopRef = db.collection('shops').doc('demo-shop');
  await shopRef.set({ id: 'demo-shop', name: 'Demo Shop', ownerUid: 'demo-owner', createdAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });

  // create sample products
  for (let i = 1; i <= 5; i++) {
    const p = db.collection('products').doc();
    await p.set({ id: p.id, shopId: 'demo-shop', ownerUid: 'demo-owner', name: `Sample product ${i}`, price: 1000 * i, currency: 'eur', stock: 10, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  }


  // create demo users (admin, client, merchant, courier)
  async function ensureUser(email: string, pw: string, role: string, uidHint: string) {
    let userRecord: admin.auth.UserRecord | null = null;
    try {
      userRecord = await admin.auth().getUserByEmail(email);
      console.log('User exists', email, userRecord.uid);
    } catch (e) {
      userRecord = await admin.auth().createUser({ email, password: pw, displayName: email.split('@')[0] });
      console.log('Created user', email, userRecord.uid);
    }
    // set custom claim
    await admin.auth().setCustomUserClaims(userRecord.uid, { role });
    await db.collection('users').doc(userRecord.uid).set({ uid: userRecord.uid, email, role, status: 'verified', createdAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    return userRecord.uid;
  }

  const adminUid = await ensureUser('admin@greendrop.com', 'Test@123', 'admin', 'demo-admin');
  const clientUid = await ensureUser('client@greendrop.com', 'Test@123', 'client', 'demo-client');
  const merchantUid = await ensureUser('merchant@greendrop.com', 'Test@123', 'merchant', 'demo-owner');
  const courierUid = await ensureUser('courier@greendrop.com', 'Test@123', 'courier', 'demo-courier');

  // create demo courier doc
  await db.collection('couriers').doc(courierUid).set({ uid: courierUid, online: true, lastGeo: { lat: 48.8566, lng: 2.3522 }, createdAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });

  // create demo orders
  const order = db.collection('orders').doc();
  await order.set({ id: order.id, clientId: clientUid, shopId: 'demo-shop', items: [{ productId: '1', name: 'Sample', price: 1000, qty: 1 }], amount: { subtotal: 1000, delivery: 300, total: 1300, currency: 'eur' }, status: 'pending', createdAt: admin.firestore.FieldValue.serverTimestamp() });

  console.log('Seed complete');
}

seed().catch(err => { console.error(err); process.exit(1); });
