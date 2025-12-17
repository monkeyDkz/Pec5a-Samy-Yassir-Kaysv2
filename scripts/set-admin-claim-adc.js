const admin = require('firebase-admin');

admin.initializeApp();

async function run() {
  const email = process.argv[2];
  if (!email) { console.error('Usage: node set-admin-claim-adc.js admin@domain.tld'); process.exit(1); }
  try {
    const user = await admin.auth().getUserByEmail(email);
    await admin.auth().setCustomUserClaims(user.uid, { admin: true });
    console.log('Claim set for', user.uid);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}
run();
