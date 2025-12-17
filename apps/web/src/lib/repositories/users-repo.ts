import {
  queryDocuments,
  updateDocument,
  where,
  orderBy,
  limit,
  startAfter,
  type DocumentSnapshot,
} from "@/src/lib/firebase/firestore"
import type { User, UserRole, UserStatus } from "@/src/types"

export interface ListUsersFilters {
  search?: string
  role?: UserRole | "all"
  status?: UserStatus | "all"
  pageSize?: number
  cursor?: DocumentSnapshot
}

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function listUsers(filters: ListUsersFilters = {}): Promise<User[]> {
  const { role, status, pageSize = 20, cursor } = filters
  const constraints = []

  if (role && role !== "all") {
    constraints.push(where("role", "==", role))
  }

  if (status && status !== "all") {
    constraints.push(where("status", "==", status))
  }

  constraints.push(orderBy("createdAt", "desc"))
  constraints.push(limit(pageSize))

  if (cursor) {
    constraints.push(startAfter(cursor))
  }

  return queryDocuments<User>("users", constraints)
}

export async function updateUser(uid: string, patch: Partial<User>): Promise<void> {
  await updateDocument<User>("users", uid, {
    ...patch,
    updatedAt: new Date(),
  })
}
