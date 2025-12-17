import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const auth = admin.auth();

async function writeAuditLog(action: string, details: any) {
  const ref = db.collection('auditLogs').doc();
  await ref.set({
    action,
    details,
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });
}

export { admin, db, auth, writeAuditLog };
