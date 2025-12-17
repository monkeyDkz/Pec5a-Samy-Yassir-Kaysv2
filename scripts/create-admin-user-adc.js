const admin = require('firebase-admin');

admin.initializeApp(); // utilise Application Default Credentials (ADC) ou SA si fourni via env

async function run() {
  const email = process.argv[2];
  const password = process.argv[3];
  const displayName = process.argv[4] || null;

  if (!email || !password) {
    console.error('Usage: node create-admin-user-adc.js admin@domain.tld "P@ssw0rd" "Display Name"');
    process.exit(1);
  }

  try {
    let userRecord;
    try {
      userRecord = await admin.auth().getUserByEmail(email);
      console.log('User exists, uid=', userRecord.uid);
    } catch (err) {
      console.log('Creating user...');
      userRecord = await admin.auth().createUser({
        email,
        password,
        displayName,
        emailVerified: true,
      });
      console.log('Created user uid=', userRecord.uid);
    }

    console.log('Setting custom claims { admin: true } ...');
    await admin.auth().setCustomUserClaims(userRecord.uid, { admin: true });

    console.log('Writing /users/{uid} document in Firestore ...');
    const db = admin.firestore();
    await db.doc(`users/${userRecord.uid}`).set({
      email,
      displayName: displayName || null,
      role: 'admin',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    console.log('Done. uid=', userRecord.uid);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

run();
