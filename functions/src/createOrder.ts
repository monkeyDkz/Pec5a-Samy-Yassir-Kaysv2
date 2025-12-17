import * as functions from 'firebase-functions';
import { db, admin, writeAuditLog } from './lib/admin';
import validators from './shared/validators';

export const createOrder = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const clientId = context.auth.uid;

  const parsed = validators.createOrderSchema.safeParse(data.order || data);
  if (!parsed.success) {
    throw new functions.https.HttpsError('invalid-argument', JSON.stringify(parsed.error.flatten()));
  }

  const orderData = parsed.data;

  // Simple pricing calculation placeholder
  const subtotal = orderData.items.reduce((s: number, it: any) => s + (it.price || 0) * it.qty, 0);
  const delivery = 300; // fixed delivery for demo
  const total = subtotal + delivery;

  const now = admin.firestore.FieldValue.serverTimestamp();
  const orderRef = db.collection('orders').doc();
  const order = Object.assign({}, orderData, {
    id: orderRef.id,
    clientId,
    amount: { subtotal, delivery, total, currency: 'eur' },
    status: 'awaiting_payment',
    createdAt: now
  });

  await orderRef.set(order);

  // enqueue a job to process payment / match after payment
  await db.collection('jobQueue').add({
    type: 'orderCreated',
    orderId: orderRef.id,
    createdAt: now
  });

  await writeAuditLog('order.created', { orderId: orderRef.id, clientId });
  return { ok: true, orderId: orderRef.id };
});
