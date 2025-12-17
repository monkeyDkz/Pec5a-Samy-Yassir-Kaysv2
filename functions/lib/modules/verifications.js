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
exports.reviewVerification = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("../lib/admin");
const validators_1 = require("../shared/validators");
exports.reviewVerification = functions.https.onCall(async (data, context) => {
    if (!context.auth)
        throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
    const uid = context.auth.uid;
    // Only admin
    const callerDoc = await admin_1.db.collection('users').doc(uid).get();
    if (!callerDoc.exists || callerDoc.data()?.role !== 'admin') {
        throw new functions.https.HttpsError('permission-denied', 'Requires admin');
    }
    const parsed = validators_1.reviewVerificationSchema.safeParse(data);
    if (!parsed.success)
        throw new functions.https.HttpsError('invalid-argument', 'invalid payload');
    const { verificationId, approve, notes } = parsed.data;
    const vRef = admin_1.db.collection('verifications').doc(verificationId);
    const vSnap = await vRef.get();
    if (!vSnap.exists)
        throw new functions.https.HttpsError('not-found', 'Verification not found');
    const v = vSnap.data();
    await vRef.update({ status: approve ? 'approved' : 'rejected', reviewedBy: uid, reviewedAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), notes: notes || null });
    if (v.uid) {
        await admin_1.db.collection('users').doc(v.uid).update({ status: approve ? 'verified' : 'rejected' });
    }
    await (0, admin_1.writeAuditLog)('verification.reviewed', { verificationId, by: uid, approve, notes });
    return { ok: true };
});
