import { EventContext } from 'firebase-functions';
import { admin, db, writeAuditLog } from './lib/admin';

export default async function onUserCreated(user: admin.auth.UserRecord, context: EventContext) {
  const uid = user.uid;
  const doc = db.collection('users').doc(uid);
  const now = admin.firestore.FieldValue.serverTimestamp();

  await doc.set({
    uid,
    email: user.email || null,
    phoneNumber: user.phoneNumber || null,
    displayName: user.displayName || null,
    role: 'client',
    status: 'unverified',
    createdAt: now
  });

  await writeAuditLog('user.created', { uid, email: user.email });
}
