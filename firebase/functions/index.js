const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

async function handleCreateAdmin(req, res) {
  if (req.method !== "POST") return res.status(405).send("Method Not Allowed");
  const key = req.get("x-admin-key") || req.query.key;
  const secret = functions.config().admin?.key || process.env.ADMIN_DEPLOY_KEY;
  if (!secret || key !== secret) return res.status(401).send("Unauthorized");

  const { email, password, displayName } = req.body || {};
  if (!email || !password) return res.status(400).send("Missing email or password");

  try {
    let userRecord;
    try { userRecord = await admin.auth().getUserByEmail(email); } catch (e) { /* not found */ }
    if (!userRecord) {
      userRecord = await admin.auth().createUser({
        email,
        password,
        displayName,
        emailVerified: true
      });
    }
    await admin.auth().setCustomUserClaims(userRecord.uid, { admin: true });
    await admin.firestore().doc(`users/${userRecord.uid}`).set({
      email,
      displayName: displayName || null,
      role: "admin",
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    return res.json({ success: true, uid: userRecord.uid });
  } catch (err) {
    console.error(err);
    return res.status(500).send(err.message || String(err));
  }
}

exports.createAdmin = functions.region('europe-west1')
  .runWith({ memory: "128MB", timeoutSeconds: 60 })
  .https.onRequest(handleCreateAdmin);
