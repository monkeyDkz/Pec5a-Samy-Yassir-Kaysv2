import * as functions from 'firebase-functions';
import { db, admin, writeAuditLog } from '../lib/admin';

export const moderateTarget = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const caller = await db.collection('users').doc(uid).get();
  if (!caller.exists || caller.data()?.role !== 'admin') throw new functions.https.HttpsError('permission-denied', 'Requires admin');

  const { collection, id, action, reason } = data;
  if (!collection || !id || !action) throw new functions.https.HttpsError('invalid-argument', 'collection,id,action required');

  // action: remove | suspend | restore
  const ref = db.collection(collection).doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new functions.https.HttpsError('not-found', 'Target not found');

  if (action === 'remove') {
    await ref.delete();
  } else if (action === 'suspend') {
    await ref.update({ status: 'suspended', suspendedAt: admin.firestore.FieldValue.serverTimestamp(), suspendReason: reason || null });
  } else if (action === 'restore') {
    await ref.update({ status: 'active', restoredAt: admin.firestore.FieldValue.serverTimestamp() });
  } else {
    throw new functions.https.HttpsError('invalid-argument', 'unknown action');
  }

  await writeAuditLog('moderation.action', { collection, id, action, by: uid, reason: reason || null });
  return { ok: true };
});
