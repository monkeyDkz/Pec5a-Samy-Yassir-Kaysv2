// usage: node create-admin-user.js email password "Display Name"
const admin = require('firebase-admin');
const args = process.argv.slice(2);
if (args.length < 3) {
  console.error('Usage: node create-admin-user.js email password "Display Name"');
  process.exit(1);
}
const [email, password, displayName] = args;
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error('Set GOOGLE_APPLICATION_CREDENTIALS env to service-account.json path');
  process.exit(1);
}
admin.initializeApp({
  credential: admin.credential.cert(require(process.env.GOOGLE_APPLICATION_CREDENTIALS))
});
const db = admin.firestore();
(async () => {
  try {
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName,
      emailVerified: true
    });
    const uid = userRecord.uid;
    console.log('Created auth user:', uid);
    await admin.auth().setCustomUserClaims(uid, { admin: true });
    console.log('Set custom claim admin=true');
    const doc = {
      uid,
      email,
      displayName,
      role: 'admin',
      status: 'verified',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await db.collection('users').doc(uid).set(doc);
    console.log('Created Firestore user document at users/%s', uid);
    console.log('Admin user ready. UID =', uid);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
})();
