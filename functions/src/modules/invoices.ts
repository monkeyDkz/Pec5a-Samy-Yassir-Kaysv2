import * as functions from 'firebase-functions';
import { db, admin, writeAuditLog } from '../lib/admin';

// Placeholder invoice generation: create an invoice doc and mark createdAt
export const generateInvoicePdf = functions.firestore.document('orders/{orderId}').onUpdate(async (change, context) => {
  const after = change.after.data() as any;
  const orderId = context.params.orderId;
  if (after.status !== 'delivered') return;

  // Create invoice record (PDF generation omitted)
  const invRef = db.collection('invoices').doc();
  await invRef.set({ orderId, number: `INV-${invRef.id}`, total: after.amount?.total || 0, currency: after.amount?.currency || 'eur', pdfPath: null, generatedBy: 'system', createdAt: admin.firestore.FieldValue.serverTimestamp() });
  await writeAuditLog('invoice.generated', { orderId, invoiceId: invRef.id });
});
