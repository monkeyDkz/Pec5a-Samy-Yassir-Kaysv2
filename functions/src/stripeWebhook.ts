import * as functions from 'firebase-functions';
import Stripe from 'stripe';
import { db, admin, writeAuditLog } from './lib/admin';

const stripeSecret = process.env.STRIPE_SECRET || '';
const endpointSecret = process.env.STRIPE_ENDPOINT_SECRET || '';
const stripe = new Stripe(stripeSecret || 'sk_test_placeholder', { apiVersion: '2022-11-15' });

export const stripeWebhook = functions.https.onRequest(async (req, res) => {
  const sig = req.headers['stripe-signature'] as string | undefined;
  let event: Stripe.Event;

  try {
    if (endpointSecret && sig) {
      event = stripe.webhooks.constructEvent((req as any).rawBody || req.body, sig, endpointSecret);
    } else {
      event = req.body;
    }
  } catch (err: any) {
    console.error('Webhook error', err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  const id = event.id;
  const existing = await db.collection('webhookEvents').doc(id).get();
  if (existing.exists) {
    res.json({ received: true });
    return;
  }

  await db.collection('webhookEvents').doc(id).set({ event, receivedAt: admin.firestore.FieldValue.serverTimestamp() });

  try {
    if (event.type === 'payment_intent.succeeded') {
      const pi = event.data.object as any;
      // update or create payment record by intent id
      const pQuery = await db.collection('payments').where('intentId', '==', pi.id).limit(1).get();
      let pRef;
      if (pQuery.empty) {
        pRef = db.collection('payments').doc();
        await pRef.set({
          id: pRef.id,
          provider: 'stripe',
          intentId: pi.id,
          status: 'succeeded',
          amount: pi.amount_received,
          currency: pi.currency,
          raw: pi,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      } else {
        pRef = pQuery.docs[0].ref;
        await pRef.update({ status: 'succeeded', updatedAt: admin.firestore.FieldValue.serverTimestamp(), raw: pi });
      }

      // link to order via metadata.orderId
      const orderId = pi.metadata?.orderId;
      if (orderId) {
        await db.collection('orders').doc(orderId).update({ status: 'paid', paidAt: admin.firestore.FieldValue.serverTimestamp(), paymentIntentId: pi.id });
        // enqueue matching job
        await db.collection('jobQueue').add({ type: 'matchOrder', orderId, createdAt: admin.firestore.FieldValue.serverTimestamp() });
        await writeAuditLog('payment.received', { orderId, intentId: pi.id });
      }
    }
  } catch (err) {
    console.error('Error processing webhook', err);
  }

  res.json({ received: true });
});
