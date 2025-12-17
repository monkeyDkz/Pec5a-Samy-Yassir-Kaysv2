import { queryDocuments, where, orderBy, limit, startAfter, type DocumentSnapshot } from "@/src/lib/firebase/firestore"
import type { AuditLog } from "@/src/types"

export interface ListAuditLogsFilters {
  actorUid?: string
  action?: string
  pageSize?: number
  cursor?: DocumentSnapshot
}

export async function listAuditLogs(filters: ListAuditLogsFilters = {}): Promise<AuditLog[]> {
  const { actorUid, action, pageSize = 50, cursor } = filters
  const constraints = []

  if (actorUid) {
    constraints.push(where("actorUid", "==", actorUid))
  }

  if (action) {
    constraints.push(where("action", "==", action))
  }

  constraints.push(orderBy("createdAt", "desc"))
  constraints.push(limit(pageSize))

  if (cursor) {
    constraints.push(startAfter(cursor))
  }

  return queryDocuments<AuditLog>("auditLogs", constraints)
}
