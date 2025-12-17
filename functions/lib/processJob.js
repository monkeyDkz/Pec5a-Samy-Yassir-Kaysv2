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
exports.processJob = void 0;
const functions = __importStar(require("firebase-functions"));
const admin_1 = require("./lib/admin");
exports.processJob = functions.firestore.document('jobQueue/{jobId}').onCreate(async (snap, context) => {
    const job = snap.data();
    const id = context.params.jobId;
    try {
        const jobRef = admin_1.db.collection('jobQueue').doc(id);
        const jobType = job.type;
        const attempts = job.attempts || 0;
        // simple attempt limit
        if (attempts > 5) {
            await jobRef.update({ status: 'failed', attempts, lastError: 'max attempts exceeded', updatedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
            await (0, admin_1.writeAuditLog)('job.failed', { jobId: id, type: jobType });
            return;
        }
        // increment attempts
        await jobRef.update({ attempts: attempts + 1, updatedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
        if (jobType === 'matchOrder' || jobType === 'orderCreated') {
            const orderId = job.orderId;
            if (orderId) {
                // mark matching in progress
                await admin_1.db.collection('orders').doc(orderId).update({ status: 'matching', updatedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
                // simple: add a candidate field
                await admin_1.db.collection('orders').doc(orderId).update({ matchedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
            }
        }
        await jobRef.update({ processedAt: admin_1.admin.firestore.FieldValue.serverTimestamp(), status: 'done' });
        await (0, admin_1.writeAuditLog)('job.processed', { jobId: id, type: jobType });
    }
    catch (err) {
        console.error('Job failed', err);
        await admin_1.db.collection('jobQueue').doc(id).update({ status: 'error', error: String(err), updatedAt: admin_1.admin.firestore.FieldValue.serverTimestamp() });
    }
});
