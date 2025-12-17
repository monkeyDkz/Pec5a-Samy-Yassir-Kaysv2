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
exports.adminForceCancelOrRefund = exports.clientCancelOrder = exports.courierUpdateOrderStatus = exports.merchantAcceptOrder = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("../lib/admin");
const validators_1 = __importDefault(require("../shared/validators"));
exports.merchantAcceptOrder = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    const { orderId } = data;
    if (!orderId)
        throw new functions.https.HttpsError('invalid-argument', 'orderId required');
    const orderRef = admin_1.db.collection('orders').doc(orderId);
    const snap = await orderRef.get();
    if (!snap.exists)
        throw new functions.https.HttpsError('not-found', 'Order not found');
    const order = snap.data();
    // check merchant owns the shop
    const shopRef = admin_1.db.collection('shops').doc(order.shopId);
    const shopSnap = await shopRef.get();
    if (!shopSnap.exists)
        throw new functions.https.HttpsError('not-found', 'Shop not found');
    const shop = shopSnap.data();
    if (shop.ownerUid !== uid) {
        throw new functions.https.HttpsError('permission-denied', 'Only shop owner can accept');
    }
    if (order.status !== 'paid' && order.status !== 'awaiting_payment' && order.status !== 'pending') {
        throw new functions.https.HttpsError('failed-precondition', 'Order cannot be accepted in current status');
    }
    await orderRef.update({ status: 'accepted', acceptedAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), acceptedBy: uid });
    await (0, admin_1.writeAuditLog)('order.accepted', { orderId, by: uid });
    return { ok: true };
});
exports.courierUpdateOrderStatus = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    const parsed = validators_1.default.orderStatusUpdateSchema.safeParse(data);
    if (!parsed.success)
        throw new functions.https.HttpsError('invalid-argument', 'invalid payload');
    const { orderId, status } = parsed.data;
    const orderRef = admin_1.db.collection('orders').doc(orderId);
    const snap = await orderRef.get();
    if (!snap.exists)
        throw new functions.https.HttpsError('not-found', 'Order not found');
    const order = snap.data();
    if (order.courierId !== uid) {
        throw new functions.https.HttpsError('permission-denied', 'Only assigned courier can update status');
    }
    const allowed = ['accepted', 'pickup', 'en_route', 'delivered'];
    if (!allowed.includes(status))
        throw new functions.https.HttpsError('invalid-argument', 'status not allowed');
    const field = `${status}At`;
    const update = { status };
    update[field] = admin_1.admin.firestore.FieldValue.serverTimestamp();
    await orderRef.update(update);
    await (0, admin_1.writeAuditLog)('order.status_changed_by_courier', { orderId, status, by: uid });
    return { ok: true };
});
exports.clientCancelOrder = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    const parsed = validators_1.default.cancelOrderSchema.safeParse(data);
    if (!parsed.success)
        throw new functions.https.HttpsError('invalid-argument', 'invalid payload');
    const { orderId, reason } = parsed.data;
    const orderRef = admin_1.db.collection('orders').doc(orderId);
    const snap = await orderRef.get();
    if (!snap.exists)
        throw new functions.https.HttpsError('not-found', 'Order not found');
    const order = snap.data();
    if (order.clientId !== uid)
        throw new functions.https.HttpsError('permission-denied', 'Only client can cancel');
    // allow cancel only in early states
    const cancellable = ['pending', 'awaiting_payment', 'paid'];
    if (!cancellable.includes(order.status))
        throw new functions.https.HttpsError('failed-precondition', 'Order cannot be canceled at this stage');
    await orderRef.update({ status: 'cancelled', cancelledAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), cancelReason: reason || null });
    await (0, admin_1.writeAuditLog)('order.cancelled_by_client', { orderId, by: uid, reason });
    return { ok: true };
});
exports.adminForceCancelOrRefund = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    const caller = await admin_1.db.collection('users').doc(uid).get();
    if (!caller.exists || caller.data()?.role !== 'admin')
        throw new functions.https.HttpsError('permission-denied', 'Requires admin');
    const { orderId, refund } = data;
    if (!orderId)
        throw new functions.https.HttpsError('invalid-argument', 'orderId required');
    const orderRef = admin_1.db.collection('orders').doc(orderId);
    const snap = await orderRef.get();
    if (!snap.exists)
        throw new functions.https.HttpsError('not-found', 'Order not found');
    const order = snap.data();
    await orderRef.update({ status: refund ? 'refunded' : 'cancelled', updatedAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), adminActionBy: uid });
    await (0, admin_1.writeAuditLog)('order.admin_cancel_or_refund', { orderId, by: uid, refund: !!refund });
    // note: refund logic can be called via payments.refundPayment callable separately
    return { ok: true };
});
