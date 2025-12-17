import { Badge } from "@/components/ui/badge"
import type { UserStatus, VerificationStatus, OrderStatus, DisputeStatus, ModerationStatus } from "@/types"

type AllStatus = UserStatus | VerificationStatus | OrderStatus | DisputeStatus | ModerationStatus

interface StatusBadgeProps {
  status: AllStatus
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  // User/Verification statuses
  pending: { label: "Pending", variant: "outline" },
  verified: { label: "Verified", variant: "default" },
  approved: { label: "Approved", variant: "default" },
  rejected: { label: "Rejected", variant: "destructive" },
  suspended: { label: "Suspended", variant: "destructive" },

  // Order statuses
  confirmed: { label: "Confirmed", variant: "default" },
  preparing: { label: "Preparing", variant: "secondary" },
  ready: { label: "Ready", variant: "default" },
  picked_up: { label: "Picked Up", variant: "default" },
  delivering: { label: "Delivering", variant: "default" },
  delivered: { label: "Delivered", variant: "default" },
  cancelled: { label: "Cancelled", variant: "destructive" },

  // Dispute statuses
  open: { label: "Open", variant: "destructive" },
  investigating: { label: "Investigating", variant: "outline" },
  resolved: { label: "Resolved", variant: "default" },

  // Moderation statuses
  removed: { label: "Removed", variant: "destructive" },
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, variant: "outline" as const }

  return <Badge variant={config.variant}>{config.label}</Badge>
}
