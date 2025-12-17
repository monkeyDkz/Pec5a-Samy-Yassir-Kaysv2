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
exports.moderateTarget = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("../lib/admin");
exports.moderateTarget = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    const caller = await admin_1.db.collection('users').doc(uid).get();
    if (!caller.exists || caller.data()?.role !== 'admin')
        throw new functions.https.HttpsError('permission-denied', 'Requires admin');
    const { collection, id, action, reason } = data;
    if (!collection || !id || !action)
        throw new functions.https.HttpsError('invalid-argument', 'collection,id,action required');
    // action: remove | suspend | restore
    const ref = admin_1.db.collection(collection).doc(id);
    const snap = await ref.get();
    if (!snap.exists)
        throw new functions.https.HttpsError('not-found', 'Target not found');
    if (action === 'remove') {
        await ref.delete();
    }
    else if (action === 'suspend') {
        await ref.update({ status: 'suspended', suspendedAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), suspendReason: reason || null });
    }
    else if (action === 'restore') {
        await ref.update({ status: 'active', restoredAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
    }
    else {
        throw new functions.https.HttpsError('invalid-argument', 'unknown action');
    }
    await (0, admin_1.writeAuditLog)('moderation.action', { collection, id, action, by: uid, reason: reason || null });
    return { ok: true };
});
