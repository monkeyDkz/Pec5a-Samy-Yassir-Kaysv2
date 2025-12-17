import * as functions from 'firebase-functions';
import { db, admin, writeAuditLog } from '../lib/admin';
import { disputeSchema } from '../shared/validators';

export const openDispute = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const parsed = disputeSchema.safeParse(data);
  if (!parsed.success) throw new functions.https.HttpsError('invalid-argument', 'invalid payload');
  const { orderId, reason, description } = parsed.data;

  // verify order exists
  const orderSnap = await db.collection('orders').doc(orderId).get();
  if (!orderSnap.exists) throw new functions.https.HttpsError('not-found', 'Order not found');

  const dRef = db.collection('disputes').doc();
  await dRef.set({ id: dRef.id, orderId, openedBy: uid, reason, description: description || null, status: 'open', createdAt: admin.firestore.FieldValue.serverTimestamp() });
  await writeAuditLog('dispute.opened', { disputeId: dRef.id, orderId, by: uid });
  return { ok: true, disputeId: dRef.id };
});

export const resolveDispute = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const caller = await db.collection('users').doc(uid).get();
  if (!caller.exists || caller.data()?.role !== 'admin') throw new functions.https.HttpsError('permission-denied', 'Requires admin');

  const { disputeId, resolution, refund } = data;
  if (!disputeId || !resolution) throw new functions.https.HttpsError('invalid-argument', 'disputeId and resolution required');

  const dRef = db.collection('disputes').doc(disputeId);
  const dSnap = await dRef.get();
  if (!dSnap.exists) throw new functions.https.HttpsError('not-found', 'Dispute not found');

  await dRef.update({ status: 'resolved', resolution, resolvedBy: uid, resolvedAt: admin.firestore.FieldValue.serverTimestamp(), refund: refund || null });
  await writeAuditLog('dispute.resolved', { disputeId, by: uid, resolution, refund });

  // optionally mark order refunded / cancelled depending on resolution
  const dispute = dSnap.data() as any;
  if (refund && dispute.orderId) {
    await db.collection('orders').doc(dispute.orderId).update({ status: 'refunded', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
  }

  return { ok: true };
});
