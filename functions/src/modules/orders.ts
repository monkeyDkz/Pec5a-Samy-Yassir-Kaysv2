import * as functions from 'firebase-functions';
import { db, admin, writeAuditLog } from '../lib/admin';
import validators from '../shared/validators';

export const merchantAcceptOrder = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const { orderId } = data;
  if (!orderId) throw new functions.https.HttpsError('invalid-argument', 'orderId required');

  const orderRef = db.collection('orders').doc(orderId);
  const snap = await orderRef.get();
  if (!snap.exists) throw new functions.https.HttpsError('not-found', 'Order not found');
  const order = snap.data() as any;

  // check merchant owns the shop
  const shopRef = db.collection('shops').doc(order.shopId);
  const shopSnap = await shopRef.get();
  if (!shopSnap.exists) throw new functions.https.HttpsError('not-found', 'Shop not found');
  const shop = shopSnap.data() as any;
  if (shop.ownerUid !== uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only shop owner can accept');
  }

  if (order.status !== 'paid' && order.status !== 'awaiting_payment' && order.status !== 'pending') {
    throw new functions.https.HttpsError('failed-precondition', 'Order cannot be accepted in current status');
  }

  await orderRef.update({ status: 'accepted', acceptedAt: admin.firestore.FieldValue.serverTimestamp(), acceptedBy: uid });
  await writeAuditLog('order.accepted', { orderId, by: uid });
  return { ok: true };
});

export const courierUpdateOrderStatus = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const parsed = validators.orderStatusUpdateSchema.safeParse(data);
  if (!parsed.success) throw new functions.https.HttpsError('invalid-argument', 'invalid payload');

  const { orderId, status } = parsed.data;
  const orderRef = db.collection('orders').doc(orderId);
  const snap = await orderRef.get();
  if (!snap.exists) throw new functions.https.HttpsError('not-found', 'Order not found');
  const order = snap.data() as any;

  if (order.courierId !== uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only assigned courier can update status');
  }

  const allowed = ['accepted', 'pickup', 'en_route', 'delivered'];
  if (!allowed.includes(status)) throw new functions.https.HttpsError('invalid-argument', 'status not allowed');

  const field = `${status}At`;
  const update: any = { status };
  update[field] = admin.firestore.FieldValue.serverTimestamp();

  await orderRef.update(update);
  await writeAuditLog('order.status_changed_by_courier', { orderId, status, by: uid });
  return { ok: true };
});

export const clientCancelOrder = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const parsed = validators.cancelOrderSchema.safeParse(data);
  if (!parsed.success) throw new functions.https.HttpsError('invalid-argument', 'invalid payload');
  const { orderId, reason } = parsed.data;

  const orderRef = db.collection('orders').doc(orderId);
  const snap = await orderRef.get();
  if (!snap.exists) throw new functions.https.HttpsError('not-found', 'Order not found');
  const order = snap.data() as any;

  if (order.clientId !== uid) throw new functions.https.HttpsError('permission-denied', 'Only client can cancel');
  // allow cancel only in early states
  const cancellable = ['pending', 'awaiting_payment', 'paid'];
  if (!cancellable.includes(order.status)) throw new functions.https.HttpsError('failed-precondition', 'Order cannot be canceled at this stage');

  await orderRef.update({ status: 'cancelled', cancelledAt: admin.firestore.FieldValue.serverTimestamp(), cancelReason: reason || null });
  await writeAuditLog('order.cancelled_by_client', { orderId, by: uid, reason });
  return { ok: true };
});

export const adminForceCancelOrRefund = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const caller = await db.collection('users').doc(uid).get();
  if (!caller.exists || caller.data()?.role !== 'admin') throw new functions.https.HttpsError('permission-denied', 'Requires admin');

  const { orderId, refund } = data;
  if (!orderId) throw new functions.https.HttpsError('invalid-argument', 'orderId required');

  const orderRef = db.collection('orders').doc(orderId);
  const snap = await orderRef.get();
  if (!snap.exists) throw new functions.https.HttpsError('not-found', 'Order not found');
  const order = snap.data() as any;

  await orderRef.update({ status: refund ? 'refunded' : 'cancelled', updatedAt: admin.firestore.FieldValue.serverTimestamp(), adminActionBy: uid });
  await writeAuditLog('order.admin_cancel_or_refund', { orderId, by: uid, refund: !!refund });

  // note: refund logic can be called via payments.refundPayment callable separately
  return { ok: true };
});
