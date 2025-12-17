// usage: node set-admin-claim.js <UID>
const admin = require('firebase-admin');
const uid = process.argv[2];
if (!uid) {
  console.error('Usage: node set-admin-claim.js <UID>');
  process.exit(1);
}
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error('Set GOOGLE_APPLICATION_CREDENTIALS env to service-account.json path');
  process.exit(1);
}
admin.initializeApp({
  credential: admin.credential.cert(require(process.env.GOOGLE_APPLICATION_CREDENTIALS))
});
admin.auth().setCustomUserClaims(uid, { admin: true })
  .then(() => { console.log('Claim set for', uid); process.exit(0); })
  .catch(err => { console.error(err); process.exit(1); });
