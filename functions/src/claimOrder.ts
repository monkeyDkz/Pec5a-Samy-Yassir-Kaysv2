import * as functions from 'firebase-functions';
import { db, admin, writeAuditLog } from './lib/admin';

export const claimOrder = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const courierId = context.auth.uid;
  const { orderId } = data;
  if (!orderId) throw new functions.https.HttpsError('invalid-argument', 'orderId required');

  const orderRef = db.collection('orders').doc(orderId);

  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists) throw new functions.https.HttpsError('not-found', 'Order not found');
      const order = snap.data() as any;
      if (order.status !== 'pending' || order.courierId) {
        throw new functions.https.HttpsError('failed-precondition', 'Order already claimed or not pending');
      }
      tx.update(orderRef, { courierId, status: 'claimed', claimedAt: admin.firestore.FieldValue.serverTimestamp() });
    });
  } catch (err: any) {
    if (err instanceof functions.https.HttpsError) throw err;
    throw new functions.https.HttpsError('internal', err.message || 'Failed to claim');
  }

  await writeAuditLog('order.claimed', { orderId, courierId });
  return { ok: true };
});
