import {
  queryDocuments,
  updateDocument,
  where,
  orderBy,
  limit,
  startAfter,
  type DocumentSnapshot,
} from "@/src/lib/firebase/firestore"
import type { Dispute, DisputeStatus } from "@/src/types"

export interface ListDisputesFilters {
  status?: DisputeStatus | "all"
  pageSize?: number
  cursor?: DocumentSnapshot
}

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function listDisputes(filters: ListDisputesFilters = {}): Promise<Dispute[]> {
  const { status, pageSize = 20, cursor } = filters
  const constraints = []

  if (status && status !== "all") {
    constraints.push(where("status", "==", status))
  }

  constraints.push(orderBy("createdAt", "desc"))
  constraints.push(limit(pageSize))

  if (cursor) {
    constraints.push(startAfter(cursor))
  }

  return queryDocuments<Dispute>("disputes", constraints)
}

export async function updateDispute(id: string, patch: Partial<Dispute>): Promise<void> {
  await updateDocument<Dispute>("disputes", id, {
    ...patch,
    updatedAt: new Date(),
  })
}
