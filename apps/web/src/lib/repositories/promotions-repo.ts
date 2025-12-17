import {
  queryDocuments,
  getDocument,
  setDocument,
  updateDocument,
  deleteDocument,
  orderBy,
  limit,
} from "@/src/lib/firebase/firestore"
import type { Promotion } from "@/src/types"

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function listPromotions(): Promise<Promotion[]> {
  return queryDocuments<Promotion>("promotions", [orderBy("createdAt", "desc"), limit(100)])
}

export async function getPromotion(id: string): Promise<Promotion | null> {
  return getDocument<Promotion>("promotions", id)
}

export async function createPromotion(id: string, promotion: Omit<Promotion, "id">): Promise<void> {
  await setDocument<Promotion>("promotions", id, promotion)
}

export async function updatePromotion(id: string, patch: Partial<Promotion>): Promise<void> {
  await updateDocument<Promotion>("promotions", id, patch)
}

export async function deletePromotion(id: string): Promise<void> {
  await deleteDocument("promotions", id)
}
