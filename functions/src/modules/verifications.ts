import * as functions from 'firebase-functions';
import { db, admin, writeAuditLog } from '../lib/admin';
import { reviewVerificationSchema } from '../shared/validators';

export const reviewVerification = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;

  // Only admin
  const callerDoc = await db.collection('users').doc(uid).get();
  if (!callerDoc.exists || callerDoc.data()?.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Requires admin');
  }

  const parsed = reviewVerificationSchema.safeParse(data);
  if (!parsed.success) throw new functions.https.HttpsError('invalid-argument', 'invalid payload');
  const { verificationId, approve, notes } = parsed.data;

  const vRef = db.collection('verifications').doc(verificationId);
  const vSnap = await vRef.get();
  if (!vSnap.exists) throw new functions.https.HttpsError('not-found', 'Verification not found');
  const v = vSnap.data() as any;

  await vRef.update({ status: approve ? 'approved' : 'rejected', reviewedBy: uid, reviewedAt: admin.firestore.FieldValue.serverTimestamp(), notes: notes || null });

  if (v.uid) {
    await db.collection('users').doc(v.uid).update({ status: approve ? 'verified' : 'rejected' });
  }

  await writeAuditLog('verification.reviewed', { verificationId, by: uid, approve, notes });
  return { ok: true };
});
