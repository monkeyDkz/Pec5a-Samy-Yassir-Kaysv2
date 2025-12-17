"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripeWebhook = void 0;
const functions = __importStar(require("firebase-functions"));
const stripe_1 = __importDefault(require("stripe"));
const admin_1 = require("./lib/admin");
const stripeSecret = process.env.STRIPE_SECRET || '';
const endpointSecret = process.env.STRIPE_ENDPOINT_SECRET || '';
const stripe = new stripe_1.default(stripeSecret || 'sk_test_placeholder', { apiVersion: '2022-11-15' });
exports.stripeWebhook = functions.https.onRequest(async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;
    try {
        if (endpointSecret && sig) {
            event = stripe.webhooks.constructEvent(req.rawBody || req.body, sig, endpointSecret);
        }
        else {
            event = req.body;
        }
    }
    catch (err) {
        console.error('Webhook error', err.message);
        res.status(400).send(`Webhook Error: ${err.message}`);
        return;
    }
    const id = event.id;
    const existing = await admin_1.db.collection('webhookEvents').doc(id).get();
    if (existing.exists) {
        res.json({ received: true });
        return;
    }
    await admin_1.db.collection('webhookEvents').doc(id).set({ event, receivedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
    try {
        if (event.type === 'payment_intent.succeeded') {
            const pi = event.data.object;
            // update or create payment record by intent id
            const pQuery = await admin_1.db.collection('payments').where('intentId', '==', pi.id).limit(1).get();
            let pRef;
            if (pQuery.empty) {
                pRef = admin_1.db.collection('payments').doc();
                await pRef.set({
                    id: pRef.id,
                    provider: 'stripe',
                    intentId: pi.id,
                    status: 'succeeded',
                    amount: pi.amount_received,
                    currency: pi.currency,
                    raw: pi,
                    createdAt: admin_1.admin.firestore.FieldValue.serverTimestamp()
                });
            }
            else {
                pRef = pQuery.docs[0].ref;
                await pRef.update({ status: 'succeeded', updatedAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), raw: pi });
            }
            // link to order via metadata.orderId
            const orderId = pi.metadata?.orderId;
            if (orderId) {
                await admin_1.db.collection('orders').doc(orderId).update({ status: 'paid', paidAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), paymentIntentId: pi.id });
                // enqueue matching job
                await admin_1.db.collection('jobQueue').add({ type: 'matchOrder', orderId, createdAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
                await (0, admin_1.writeAuditLog)('payment.received', { orderId, intentId: pi.id });
            }
        }
    }
    catch (err) {
        console.error('Error processing webhook', err);
    }
    res.json({ received: true });
});
