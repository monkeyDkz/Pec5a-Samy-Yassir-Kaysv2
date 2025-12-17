import {
  queryDocuments,
  updateDocument,
  where,
  orderBy,
  limit,
  startAfter,
  type DocumentSnapshot,
} from "@/src/lib/firebase/firestore"
import type { ModerationQueue, ModerationStatus } from "@/src/types"

export interface ListModerationFilters {
  status?: ModerationStatus | "all"
  pageSize?: number
  cursor?: DocumentSnapshot
}

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function listModerationQueue(filters: ListModerationFilters = {}): Promise<ModerationQueue[]> {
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

  return queryDocuments<ModerationQueue>("moderationQueue", constraints)
}

export async function updateModerationItem(id: string, status: ModerationStatus): Promise<void> {
  await updateDocument<ModerationQueue>("moderationQueue", id, {
    status,
    resolvedAt: status !== "pending" ? new Date() : undefined,
  })
}
