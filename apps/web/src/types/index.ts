// TypeScript interfaces matching Firestore collections

export type UserRole = "client" | "merchant" | "courier" | "admin"
export type UserStatus = "pending" | "verified" | "rejected" | "suspended"
export type VerificationType = "client_id" | "client_rx" | "merchant_license" | "courier_license"
export type VerificationStatus = "pending" | "approved" | "rejected"
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "picked_up"
  | "delivering"
  | "delivered"
  | "cancelled"
export type DisputeStatus = "open" | "investigating" | "resolved" | "rejected"
export type PaymentStatus = "pending" | "processing" | "completed" | "failed" | "refunded"
export type ModerationStatus = "pending" | "approved" | "removed"
export type JobStatus = "pending" | "processing" | "completed" | "failed"

export interface User {
  id?: string
  uid: string
  role: UserRole
  status: UserStatus
  email: string
  displayName?: string
  phone?: string
  termsAcceptedAt?: Date
  createdAt: Date
  updatedAt: Date
  flags?: Record<string, boolean>
}

export interface Verification {
  id?: string
  uid: string
  type: VerificationType
  status: VerificationStatus
  files: string[]
  notes?: string
  reviewedBy?: string
  reviewedAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface Shop {
  id?: string
  ownerUid: string
  name: string
  bio?: string
  address: string
  geo?: { lat: number; lng: number }
  status: UserStatus
  openingHours?: Record<string, { open: string; close: string }>
  deliveryRadiusKm?: number
  metrics?: Record<string, number>
}

export interface Product {
  id?: string
  shopId: string
  ownerUid: string
  name: string
  category: string
  price: number
  stock: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Order {
  id?: string
  clientId: string
  shopId: string
  courierId?: string
  items: Array<{ productId: string; quantity: number; price: number }>
  amount: {
    subtotal: number
    delivery: number
    total: number
    currency: string
  }
  address: string
  status: OrderStatus
  timeline: Record<string, Date>
  requiresKyc: boolean
  legalZoneId?: string
  paymentId?: string
  invoiceId?: string
  reviewId?: string
  createdAt: Date
  updatedAt: Date
}

export interface Payment {
  id?: string
  provider: string
  intentId?: string
  status: PaymentStatus
  amount: number
  currency: string
  method?: string
  receiptUrl?: string
  createdAt: Date
  updatedAt: Date
}

export interface Invoice {
  id?: string
  number: string
  total: number
  currency: string
  pdfPath?: string
  generatedBy: string
  createdAt: Date
}

export interface Dispute {
  id?: string
  orderId: string
  openedBy: string
  reason: string
  description: string
  status: DisputeStatus
  attachments?: string[]
  refund?: {
    amount: number
    processedAt?: Date
  }
  createdAt: Date
  updatedAt: Date
}

export interface LegalZone {
  id?: string
  name: string
  country: string
  polygon?: number[][]
  bbox?: { ne: { lat: number; lng: number }; sw: { lat: number; lng: number } }
  minAge: number
  allowedCategories: string[]
  active: boolean
  updatedAt: Date
}

export interface Metrics {
  id?: string
  scope: string
  scopeId: string
  period: string
  date: Date
  kpis: Record<string, number>
  generatedAt: Date
}

export interface AuditLog {
  id?: string
  actorUid: string
  action: string
  target: {
    type: string
    id: string
  }
  metadata?: Record<string, unknown>
  ip?: string
  createdAt: Date
}

export interface ModerationQueue {
  id?: string
  target: {
    type: string
    id: string
  }
  reason: string
  status: ModerationStatus
  reportCount: number
  createdAt: Date
  resolvedAt?: Date
}

export interface AppConfig {
  id?: string
  features: Record<string, boolean>
  stripeMode: "test" | "live"
  trackingIntervalSec: number
  maxOrderLocs: number
}

export interface Promotion {
  id?: string
  code: string
  scope: "global" | "shop" | "user"
  type: "percentage" | "fixed"
  value: number
  minTotal?: number
  startsAt: Date
  endsAt: Date
  usageLimit?: number
  usedCount: number
  active: boolean
}

export interface JobQueue {
  id?: string
  type: string
  payload: Record<string, unknown>
  status: JobStatus
  attempts: number
  lastError?: string
  createdAt: Date
  updatedAt: Date
}
