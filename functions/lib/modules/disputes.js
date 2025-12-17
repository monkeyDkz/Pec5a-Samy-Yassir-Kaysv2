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
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveDispute = exports.openDispute = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("../lib/admin");
const validators_1 = require("../shared/validators");
exports.openDispute = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    const parsed = validators_1.disputeSchema.safeParse(data);
    if (!parsed.success)
        throw new functions.https.HttpsError('invalid-argument', 'invalid payload');
    const { orderId, reason, description } = parsed.data;
    // verify order exists
    const orderSnap = await admin_1.db.collection('orders').doc(orderId).get();
    if (!orderSnap.exists)
        throw new functions.https.HttpsError('not-found', 'Order not found');
    const dRef = admin_1.db.collection('disputes').doc();
    await dRef.set({ id: dRef.id, orderId, openedBy: uid, reason, description: description || null, status: 'open', createdAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
    await (0, admin_1.writeAuditLog)('dispute.opened', { disputeId: dRef.id, orderId, by: uid });
    return { ok: true, disputeId: dRef.id };
});
exports.resolveDispute = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    const caller = await admin_1.db.collection('users').doc(uid).get();
    if (!caller.exists || caller.data()?.role !== 'admin')
        throw new functions.https.HttpsError('permission-denied', 'Requires admin');
    const { disputeId, resolution, refund } = data;
    if (!disputeId || !resolution)
        throw new functions.https.HttpsError('invalid-argument', 'disputeId and resolution required');
    const dRef = admin_1.db.collection('disputes').doc(disputeId);
    const dSnap = await dRef.get();
    if (!dSnap.exists)
        throw new functions.https.HttpsError('not-found', 'Dispute not found');
    await dRef.update({ status: 'resolved', resolution, resolvedBy: uid, resolvedAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), refund: refund || null });
    await (0, admin_1.writeAuditLog)('dispute.resolved', { disputeId, by: uid, resolution, refund });
    // optionally mark order refunded / cancelled depending on resolution
    const dispute = dSnap.data();
    if (refund && dispute.orderId) {
        await admin_1.db.collection('orders').doc(dispute.orderId).update({ status: 'refunded', updatedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
    }
    return { ok: true };
});
