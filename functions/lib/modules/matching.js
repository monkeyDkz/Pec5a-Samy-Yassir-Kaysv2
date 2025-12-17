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
exports.runMatching = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("../lib/admin");
// Simple matching: pick nearest online courier (placeholder using lastGeo)
exports.runMatching = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const { orderId } = data;
    if (!orderId)
        throw new functions.https.HttpsError('invalid-argument', 'orderId required');
    const orderSnap = await admin_1.db.collection('orders').doc(orderId).get();
    if (!orderSnap.exists)
        throw new functions.https.HttpsError('not-found', 'Order not found');
    const order = orderSnap.data();
    // very naive: get couriers with online==true and lastGeo exists
    const couriersSnap = await admin_1.db.collection('couriers').where('online', '==', true).limit(10).get();
    let chosen = null;
    if (!couriersSnap.empty) {
        // pick first for demo
        chosen = couriersSnap.docs[0].data();
        await admin_1.db.collection('orders').doc(orderId).update({ status: 'matching', matchedAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), matchedCourierCandidate: chosen.uid });
        await (0, admin_1.writeAuditLog)('order.matching_started', { orderId, candidate: chosen.uid });
    }
    return { ok: !!chosen, candidate: chosen?.uid || null };
});
