import {
  queryDocuments,
  getDocument,
  setDocument,
  updateDocument,
  deleteDocument,
  orderBy,
  limit,
} from "@/src/lib/firebase/firestore"
import type { LegalZone } from "@/src/types"

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function listLegalZones(): Promise<LegalZone[]> {
  return queryDocuments<LegalZone>("legalZones", [orderBy("name", "asc"), limit(100)])
}

export async function getLegalZone(id: string): Promise<LegalZone | null> {
  return getDocument<LegalZone>("legalZones", id)
}

export async function createLegalZone(id: string, zone: Omit<LegalZone, "id">): Promise<void> {
  await setDocument<LegalZone>("legalZones", id, zone)
}

export async function updateLegalZone(id: string, patch: Partial<LegalZone>): Promise<void> {
  await updateDocument<LegalZone>("legalZones", id, {
    ...patch,
    updatedAt: new Date(),
  })
}

export async function deleteLegalZone(id: string): Promise<void> {
  await deleteDocument("legalZones", id)
}
