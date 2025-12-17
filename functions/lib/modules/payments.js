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
exports.refundPayment = exports.createStripePaymentIntent = void 0;
const functions = __importStar(require("firebase-functions"));
const stripe_1 = __importDefault(require("stripe"));
const admin_1 = require("../lib/admin");
const validators_1 = require("../shared/validators");
const stripeSecret = process.env.STRIPE_SECRET || '';
const stripe = new stripe_1.default(stripeSecret || 'sk_test_placeholder', { apiVersion: '2022-11-15' });
exports.createStripePaymentIntent = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const parsed = validators_1.createPaymentIntentSchema.safeParse(data);
    if (!parsed.success)
        throw new functions.https.HttpsError('invalid-argument', JSON.stringify(parsed.error.flatten()));
    const { orderId, amount, currency } = parsed.data;
    // create a PaymentIntent
    const intent = await stripe.paymentIntents.create({ amount, currency, metadata: { orderId } });
    // save payment record
    const pRef = admin_1.db.collection('payments').doc();
    await pRef.set({
        id: pRef.id,
        orderId,
        provider: 'stripe',
        intentId: intent.id,
        status: intent.status,
        amount,
        currency,
        createdAt: admin_1.admin.firestore.FieldValue.serverTimestamp(),
        raw: intent
    });
    await (0, admin_1.writeAuditLog)('payment.intent_created', { orderId, paymentId: pRef.id, by: context.auth.uid });
    return { clientSecret: intent.client_secret, paymentId: pRef.id };
});
exports.refundPayment = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    // check admin
    const caller = await admin_1.db.collection('users').doc(uid).get();
    if (!caller.exists || caller.data()?.role !== 'admin')
        throw new functions.https.HttpsError('permission-denied', 'Requires admin');
    const { paymentId, amount } = data;
    if (!paymentId)
        throw new functions.https.HttpsError('invalid-argument', 'paymentId required');
    const pDoc = await admin_1.db.collection('payments').doc(paymentId).get();
    if (!pDoc.exists)
        throw new functions.https.HttpsError('not-found', 'Payment not found');
    const payment = pDoc.data();
    if (!payment.intentId)
        throw new functions.https.HttpsError('failed-precondition', 'No intentId');
    const stripeSecret = process.env.STRIPE_SECRET || '';
    const stripe = new (await Promise.resolve().then(() => __importStar(require('stripe')))).default(stripeSecret || 'sk_test_placeholder', { apiVersion: '2022-11-15' });
    const refund = await stripe.refunds.create({ payment_intent: payment.intentId, amount: amount || undefined });
    await admin_1.db.collection('payments').doc(paymentId).update({ status: 'refunded', refund, updatedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
    await (0, admin_1.writeAuditLog)('payment.refunded', { paymentId, by: uid, refundId: refund.id });
    return { ok: true, refundId: refund.id };
});
