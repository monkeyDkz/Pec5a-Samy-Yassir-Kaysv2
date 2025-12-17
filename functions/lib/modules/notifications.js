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
exports.notifyOrderStatusChange = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("../lib/admin");
exports.notifyOrderStatusChange = functions.firestore.document('orders/{orderId}').onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    if (before?.status === after?.status)
        return;
    const orderId = context.params.orderId;
    // notify client
    const clientId = after.clientId;
    if (clientId) {
        const tokensSnap = await admin_1.db.collection('userDevices').where('uid', '==', clientId).get();
        const tokens = tokensSnap.docs.map(d => d.data().fcmToken).filter(Boolean);
        if (tokens.length) {
            await admin_1.admin.messaging().sendMulticast({ tokens, notification: { title: 'Order update', body: `Order ${orderId} is now ${after.status}` } });
        }
    }
    // admin audit
    await admin_1.db.collection('auditLogs').add({ action: 'order.status_changed', target: { collection: 'orders', id: orderId }, beforeStatus: before?.status, afterStatus: after?.status, createdAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
});
