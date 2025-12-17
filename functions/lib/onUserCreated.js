"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = onUserCreated;
const admin_1 = require("./lib/admin");
async function onUserCreated(user, context) {
    const uid = user.uid;
    const doc = admin_1.db.collection('users').doc(uid);
    const now = admin_1.admin.firestore.FieldValue.serverTimestamp();
    await doc.set({
        uid,
        email: user.email || null,
        phoneNumber: user.phoneNumber || null,
        displayName: user.displayName || null,
        role: 'client',
        status: 'unverified',
        createdAt: now
    });
    await (0, admin_1.writeAuditLog)('user.created', { uid, email: user.email });
}
