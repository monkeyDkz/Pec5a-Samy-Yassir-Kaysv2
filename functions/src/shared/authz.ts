import * as functions from 'firebase-functions';
import { db } from '../lib/admin';

export async function assertAdmin(context: functions.https.CallableContext) {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const doc = await db.collection('users').doc(uid).get();
  if (!doc.exists || doc.data()?.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Requires admin');
  }
  return uid;
}

export async function assertRole(context: functions.https.CallableContext, role: string) {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Unauthenticated');
  const uid = context.auth.uid;
  const doc = await db.collection('users').doc(uid).get();
  if (!doc.exists || doc.data()?.role !== role) {
    throw new functions.https.HttpsError('permission-denied', `Requires role ${role}`);
  }
  return uid;
}

export async function getUserRole(uid: string) {
  const doc = await db.collection('users').doc(uid).get();
  return doc.exists ? doc.data()?.role : null;
}
