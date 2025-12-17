import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  type DocumentSnapshot,
  type QueryConstraint,
  type Timestamp,
} from "firebase/firestore"
import { getFirebaseFirestore } from "./client"
import { normalizeFirebaseError } from "./errors"

// Typed Firestore helpers
export async function getDocument<T>(collectionName: string, documentId: string): Promise<T | null> {
  try {
    const db = getFirebaseFirestore()
    const docRef = doc(db, collectionName, documentId)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as T
    }
    return null
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

export async function setDocument<T>(collectionName: string, documentId: string, data: Partial<T>): Promise<void> {
  try {
    const db = getFirebaseFirestore()
    const docRef = doc(db, collectionName, documentId)
    await setDoc(docRef, data)
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

export async function updateDocument<T>(collectionName: string, documentId: string, data: Partial<T>): Promise<void> {
  try {
    const db = getFirebaseFirestore()
    const docRef = doc(db, collectionName, documentId)
    await updateDoc(docRef, data as Record<string, unknown>)
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

export async function deleteDocument(collectionName: string, documentId: string): Promise<void> {
  try {
    const db = getFirebaseFirestore()
    const docRef = doc(db, collectionName, documentId)
    await deleteDoc(docRef)
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

export async function queryDocuments<T>(collectionName: string, constraints: QueryConstraint[]): Promise<T[]> {
  try {
    const db = getFirebaseFirestore()
    const collectionRef = collection(db, collectionName)
    const q = query(collectionRef, ...constraints)
    const querySnapshot = await getDocs(q)

    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as T[]
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

// Pagination helper
export interface PaginationOptions {
  pageSize: number
  cursor?: DocumentSnapshot
}

export { where, orderBy, limit, startAfter, type DocumentSnapshot, type Timestamp }
