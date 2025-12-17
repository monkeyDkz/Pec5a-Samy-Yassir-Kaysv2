import {
  queryDocuments,
  updateDocument,
  where,
  orderBy,
  limit,
  startAfter,
  type DocumentSnapshot,
} from "@/src/lib/firebase/firestore"
import type { Verification, VerificationType, VerificationStatus } from "@/src/types"

export interface ListVerificationsFilters {
  status?: VerificationStatus | "all"
  type?: VerificationType | "all"
  pageSize?: number
  cursor?: DocumentSnapshot
}

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function listVerifications(filters: ListVerificationsFilters = {}): Promise<Verification[]> {
  const { status, type, pageSize = 20, cursor } = filters
  const constraints = []

  if (status && status !== "all") {
    constraints.push(where("status", "==", status))
  }

  if (type && type !== "all") {
    constraints.push(where("type", "==", type))
  }

  constraints.push(orderBy("createdAt", "desc"))
  constraints.push(limit(pageSize))

  if (cursor) {
    constraints.push(startAfter(cursor))
  }

  return queryDocuments<Verification>("verifications", constraints)
}

export async function approveVerification(id: string, reviewedBy: string, notes?: string): Promise<void> {
  await updateDocument<Verification>("verifications", id, {
    status: "approved",
    reviewedBy,
    reviewedAt: new Date(),
    notes,
    updatedAt: new Date(),
  })
}

export async function rejectVerification(id: string, reviewedBy: string, notes?: string): Promise<void> {
  await updateDocument<Verification>("verifications", id, {
    status: "rejected",
    reviewedBy,
    reviewedAt: new Date(),
    notes,
    updatedAt: new Date(),
  })
}
