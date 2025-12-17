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
exports.createOrder = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("./lib/admin");
const validators_1 = __importDefault(require("./shared/validators"));
exports.createOrder = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const clientId = context.auth.uid;
    const parsed = validators_1.default.createOrderSchema.safeParse(data.order || data);
    if (!parsed.success) {
        throw new functions.https.HttpsError('invalid-argument', JSON.stringify(parsed.error.flatten()));
    }
    const orderData = parsed.data;
    // Simple pricing calculation placeholder
    const subtotal = orderData.items.reduce((s, it) => s + (it.price || 0) * it.qty, 0);
    const delivery = 300; // fixed delivery for demo
    const total = subtotal + delivery;
    const now = admin_1.admin.firestore.FieldValue.serverTimestamp();
    const orderRef = admin_1.db.collection('orders').doc();
    const order = Object.assign({}, orderData, {
        id: orderRef.id,
        clientId,
        amount: { subtotal, delivery, total, currency: 'eur' },
        status: 'awaiting_payment',
        createdAt: now
    });
    await orderRef.set(order);
    // enqueue a job to process payment / match after payment
    await admin_1.db.collection('jobQueue').add({
        type: 'orderCreated',
        orderId: orderRef.id,
        createdAt: now
    });
    await (0, admin_1.writeAuditLog)('order.created', { orderId: orderRef.id, clientId });
    return { ok: true, orderId: orderRef.id };
});
