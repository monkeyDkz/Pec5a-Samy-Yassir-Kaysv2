import * as functions from 'firebase-functions';
import { admin, db } from '../lib/admin';

export const notifyOrderStatusChange = functions.firestore.document('orders/{orderId}').onUpdate(async (change, context) => {
  const before = change.before.data();
  const after = change.after.data();
  if (before?.status === after?.status) return;
  const orderId = context.params.orderId;

  // notify client
  const clientId = after.clientId;
  if (clientId) {
    const tokensSnap = await db.collection('userDevices').where('uid', '==', clientId).get();
    const tokens = tokensSnap.docs.map(d => d.data().fcmToken).filter(Boolean);
    if (tokens.length) {
      await admin.messaging().sendMulticast({ tokens, notification: { title: 'Order update', body: `Order ${orderId} is now ${after.status}` } });
    }
  }

  // admin audit
  await db.collection('auditLogs').add({ action: 'order.status_changed', target: { collection: 'orders', id: orderId }, beforeStatus: before?.status, afterStatus: after?.status, createdAt: admin.firestore.FieldValue.serverTimestamp() });
});
