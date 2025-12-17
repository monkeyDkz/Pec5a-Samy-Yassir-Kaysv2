import * as functions from 'firebase-functions';
import { db, admin, writeAuditLog } from '../lib/admin';

// Simple matching: pick nearest online courier (placeholder using lastGeo)
export const runMatching = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const { orderId } = data;
  if (!orderId) throw new functions.https.HttpsError('invalid-argument', 'orderId required');

  const orderSnap = await db.collection('orders').doc(orderId).get();
  if (!orderSnap.exists) throw new functions.https.HttpsError('not-found', 'Order not found');
  const order = orderSnap.data() as any;

  // very naive: get couriers with online==true and lastGeo exists
  const couriersSnap = await db.collection('couriers').where('online', '==', true).limit(10).get();
  let chosen: any = null;
  if (!couriersSnap.empty) {
    // pick first for demo
    chosen = couriersSnap.docs[0].data();
    await db.collection('orders').doc(orderId).update({ status: 'matching', matchedAt: admin.firestore.FieldValue.serverTimestamp(), matchedCourierCandidate: chosen.uid });
    await writeAuditLog('order.matching_started', { orderId, candidate: chosen.uid });
  }

  return { ok: !!chosen, candidate: chosen?.uid || null };
});
