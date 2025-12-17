import * as functions from 'firebase-functions';
import { db, writeAuditLog, admin } from './lib/admin';

export const approveVerification = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');

  const callerUid = context.auth.uid;
  // Check caller is admin
  const callerDoc = await db.collection('users').doc(callerUid).get();
  if (!callerDoc.exists || callerDoc.data()?.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Requires admin');
  }

  const { verificationId } = data;
  if (!verificationId) throw new functions.https.HttpsError('invalid-argument', 'verificationId required');

  const vRef = db.collection('verifications').doc(verificationId);
  const vSnap = await vRef.get();
  if (!vSnap.exists) throw new functions.https.HttpsError('not-found', 'Verification not found');

  await vRef.update({ status: 'approved', reviewedBy: callerUid, reviewedAt: admin.firestore.FieldValue.serverTimestamp() });
  const uid = vSnap.data()?.uid;
  if (uid) {
    await db.collection('users').doc(uid).update({ status: 'verified' });
  }

  await writeAuditLog('verification.approved', { verificationId, by: callerUid });
  return { ok: true };
});
