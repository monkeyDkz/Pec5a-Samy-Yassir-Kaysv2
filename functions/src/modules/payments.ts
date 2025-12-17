import * as functions from 'firebase-functions';
import Stripe from 'stripe';
import { db, admin, writeAuditLog } from '../lib/admin';
import { createPaymentIntentSchema } from '../shared/validators';

const stripeSecret = process.env.STRIPE_SECRET || '';
const stripe = new Stripe(stripeSecret || 'sk_test_placeholder', { apiVersion: '2022-11-15' });

export const createStripePaymentIntent = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const parsed = createPaymentIntentSchema.safeParse(data);
  if (!parsed.success) throw new functions.https.HttpsError('invalid-argument', JSON.stringify(parsed.error.flatten()));
  const { orderId, amount, currency } = parsed.data;

  // create a PaymentIntent
  const intent = await stripe.paymentIntents.create({ amount, currency, metadata: { orderId } });

  // save payment record
  const pRef = db.collection('payments').doc();
  await pRef.set({
    id: pRef.id,
    orderId,
    provider: 'stripe',
    intentId: intent.id,
    status: intent.status,
    amount,
    currency,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    raw: intent
  });

  await writeAuditLog('payment.intent_created', { orderId, paymentId: pRef.id, by: context.auth.uid });
  return { clientSecret: intent.client_secret, paymentId: pRef.id };
});

export const refundPayment = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  // check admin
  const caller = await db.collection('users').doc(uid).get();
  if (!caller.exists || caller.data()?.role !== 'admin') throw new functions.https.HttpsError('permission-denied', 'Requires admin');

  const { paymentId, amount } = data;
  if (!paymentId) throw new functions.https.HttpsError('invalid-argument', 'paymentId required');

  const pDoc = await db.collection('payments').doc(paymentId).get();
  if (!pDoc.exists) throw new functions.https.HttpsError('not-found', 'Payment not found');
  const payment = pDoc.data() as any;
  if (!payment.intentId) throw new functions.https.HttpsError('failed-precondition', 'No intentId');

  const stripeSecret = process.env.STRIPE_SECRET || '';
  const stripe = new (await import('stripe')).default(stripeSecret || 'sk_test_placeholder', { apiVersion: '2022-11-15' });

  const refund = await stripe.refunds.create({ payment_intent: payment.intentId, amount: amount || undefined });
  await db.collection('payments').doc(paymentId).update({ status: 'refunded', refund, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
  await writeAuditLog('payment.refunded', { paymentId, by: uid, refundId: refund.id });
  return { ok: true, refundId: refund.id };
});
