import {
  queryDocuments,
  getDocument,
  updateDocument,
  where,
  orderBy,
  limit,
  startAfter,
  type DocumentSnapshot,
} from "@/src/lib/firebase/firestore"
import type { Order, OrderStatus } from "@/src/types"

export interface ListOrdersFilters {
  status?: OrderStatus | "all"
  clientId?: string
  shopId?: string
  pageSize?: number
  cursor?: DocumentSnapshot
}

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function listOrders(filters: ListOrdersFilters = {}): Promise<Order[]> {
  const { status, clientId, shopId, pageSize = 20, cursor } = filters
  const constraints = []

  if (status && status !== "all") {
    constraints.push(where("status", "==", status))
  }

  if (clientId) {
    constraints.push(where("clientId", "==", clientId))
  }

  if (shopId) {
    constraints.push(where("shopId", "==", shopId))
  }

  constraints.push(orderBy("createdAt", "desc"))
  constraints.push(limit(pageSize))

  if (cursor) {
    constraints.push(startAfter(cursor))
  }

  return queryDocuments<Order>("orders", constraints)
}

export async function getOrder(id: string): Promise<Order | null> {
  return getDocument<Order>("orders", id)
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  const timeline = { [status]: new Date() }

  await updateDocument<Order>("orders", id, {
    status,
    timeline,
    updatedAt: new Date(),
  })
}
