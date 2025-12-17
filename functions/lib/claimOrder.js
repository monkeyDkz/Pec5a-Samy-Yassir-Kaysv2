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
exports.claimOrder = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("./lib/admin");
exports.claimOrder = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const courierId = context.auth.uid;
    const { orderId } = data;
    if (!orderId)
        throw new functions.https.HttpsError('invalid-argument', 'orderId required');
    const orderRef = admin_1.db.collection('orders').doc(orderId);
    try {
        await admin_1.db.runTransaction(async (tx) => {
            const snap = await tx.get(orderRef);
            if (!snap.exists)
                throw new functions.https.HttpsError('not-found', 'Order not found');
            const order = snap.data();
            if (order.status !== 'pending' || order.courierId) {
                throw new functions.https.HttpsError('failed-precondition', 'Order already claimed or not pending');
            }
            tx.update(orderRef, { courierId, status: 'claimed', claimedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
        });
    }
    catch (err) {
        if (err instanceof functions.https.HttpsError)
            throw err;
        throw new functions.https.HttpsError('internal', err.message || 'Failed to claim');
    }
    await (0, admin_1.writeAuditLog)('order.claimed', { orderId, courierId });
    return { ok: true };
});
