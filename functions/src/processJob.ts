import * as functions from 'firebase-functions';
import { db, writeAuditLog, admin } from './lib/admin';

export const processJob = functions.firestore.document('jobQueue/{jobId}').onCreate(async (snap, context) => {
  const job = snap.data();
  const id = context.params.jobId;

  try {
    const jobRef = db.collection('jobQueue').doc(id);
    const jobType = job.type;
    const attempts = job.attempts || 0;
    // simple attempt limit
    if (attempts > 5) {
      await jobRef.update({ status: 'failed', attempts, lastError: 'max attempts exceeded', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      await writeAuditLog('job.failed', { jobId: id, type: jobType });
      return;
    }

    // increment attempts
    await jobRef.update({ attempts: attempts + 1, updatedAt: admin.firestore.FieldValue.serverTimestamp() });

    if (jobType === 'matchOrder' || jobType === 'orderCreated') {
      const orderId = job.orderId;
      if (orderId) {
        // mark matching in progress
        await db.collection('orders').doc(orderId).update({ status: 'matching', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        // simple: add a candidate field
        await db.collection('orders').doc(orderId).update({ matchedAt: admin.firestore.FieldValue.serverTimestamp() });
      }
    }

    await jobRef.update({ processedAt: admin.firestore.FieldValue.serverTimestamp(), status: 'done' });
    await writeAuditLog('job.processed', { jobId: id, type: jobType });
  } catch (err) {
    console.error('Job failed', err);
    await db.collection('jobQueue').doc(id).update({ status: 'error', error: String(err), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
  }
});
