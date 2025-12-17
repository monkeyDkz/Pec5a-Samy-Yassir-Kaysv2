"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/page-header"
import { FilterBar, type FilterConfig } from "@/components/filter-bar"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatusBadge } from "@/components/status-badge"
import { EntityDrawer } from "@/components/entity-drawer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { SkeletonTable } from "@/components/skeleton-table"
import { EmptyState } from "@/components/empty-state"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/providers/auth-provider"
import { listVerifications, approveVerification, rejectVerification } from "@/lib/repositories/verifications-repo"
import type { Verification, VerificationType, VerificationStatus } from "@/types"
import { ShieldCheck, ExternalLink } from "lucide-react"

const typeFilters: FilterConfig = {
  key: "type",
  label: "Type",
  options: [
    { label: "Client ID", value: "client_id" },
    { label: "Client Rx", value: "client_rx" },
    { label: "Merchant License", value: "merchant_license" },
    { label: "Courier License", value: "courier_license" },
  ],
}

const statusFilters: FilterConfig = {
  key: "status",
  label: "Status",
  options: [
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
  ],
}

export default function VerificationsPage() {
  const [verifications, setVerifications] = useState<Verification[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedVerification, setSelectedVerification] = useState<Verification | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<"approve" | "reject" | null>(null)
  const [notes, setNotes] = useState("")
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const { toast } = useToast()
  const { profile } = useAuth()

  useEffect(() => {
    loadVerifications()
  }, [filterValues])

  const loadVerifications = async () => {
    setLoading(true)
    try {
      const result = await listVerifications({
        type: filterValues.type as VerificationType | "all",
        status: filterValues.status as VerificationStatus | "all",
      })
      setVerifications(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load verifications",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (action: "approve" | "reject") => {
    if (!selectedVerification || !profile) return

    try {
      if (action === "approve") {
        await approveVerification(selectedVerification.id!, profile.uid, notes)
      } else {
        await rejectVerification(selectedVerification.id!, profile.uid, notes)
      }

      toast({
        title: "Success",
        description: `Verification ${action}d successfully`,
      })
      loadVerifications()
      setDrawerOpen(false)
      setNotes("")
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : `Failed to ${action} verification`,
        variant: "destructive",
      })
    }
  }

  const openConfirmDialog = (action: "approve" | "reject") => {
    setConfirmAction(action)
    setConfirmOpen(true)
  }

  const handleConfirm = () => {
    if (confirmAction) {
      handleAction(confirmAction)
    }
    setConfirmOpen(false)
  }

  return (
    <div>
      <PageHeader title="Verifications" description="Review and approve identity and license verification requests" />

      <Card className="p-4 mb-4">
        <FilterBar
          filters={[typeFilters, statusFilters]}
          filterValues={filterValues}
          onFilterChange={(key, value) => setFilterValues((prev) => ({ ...prev, [key]: value }))}
          onClearFilters={() => setFilterValues({})}
        />
      </Card>

      <Card>
        {loading ? (
          <SkeletonTable rows={5} columns={5} />
        ) : verifications.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="No verifications found" description="Try adjusting your filters" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>User ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Files</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {verifications.map((verification) => (
                <TableRow key={verification.id}>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {verification.type.replace(/_/g, " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{verification.uid}</TableCell>
                  <TableCell>
                    <StatusBadge status={verification.status} />
                  </TableCell>
                  <TableCell>{verification.files.length} file(s)</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {verification.createdAt ? new Date(verification.createdAt).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedVerification(verification)
                        setNotes(verification.notes || "")
                        setDrawerOpen(true)
                      }}
                    >
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <EntityDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Verification Review"
        description={`${selectedVerification?.type.replace(/_/g, " ")} verification`}
      >
        {selectedVerification && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Details</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">User ID:</dt>
                  <dd className="font-mono text-xs">{selectedVerification.uid}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Type:</dt>
                  <dd className="capitalize">{selectedVerification.type.replace(/_/g, " ")}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Status:</dt>
                  <dd>
                    <StatusBadge status={selectedVerification.status} />
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Submitted:</dt>
                  <dd>
                    {selectedVerification.createdAt ? new Date(selectedVerification.createdAt).toLocaleString() : "N/A"}
                  </dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Verification Files</h3>
              <div className="space-y-2">
                {selectedVerification.files.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No files uploaded</p>
                ) : (
                  selectedVerification.files.map((file, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 border rounded-md">
                      <span className="text-sm flex-1 truncate">{file}</span>
                      <Button variant="ghost" size="sm" asChild>
                        <a href={file} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  ))
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Note: Do not store sensitive files publicly; use private Storage paths
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Review Notes</Label>
              <Textarea
                id="notes"
                placeholder="Add notes about this verification..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>

            {selectedVerification.status === "pending" && (
              <div className="flex gap-2">
                <Button onClick={() => openConfirmDialog("approve")} className="flex-1">
                  Approve
                </Button>
                <Button onClick={() => openConfirmDialog("reject")} variant="destructive" className="flex-1">
                  Reject
                </Button>
              </div>
            )}

            {selectedVerification.reviewedBy && (
              <div className="text-sm text-muted-foreground">
                <p>
                  Reviewed by: {selectedVerification.reviewedBy} on{" "}
                  {selectedVerification.reviewedAt ? new Date(selectedVerification.reviewedAt).toLocaleString() : "N/A"}
                </p>
                {selectedVerification.notes && <p className="mt-1">Notes: {selectedVerification.notes}</p>}
              </div>
            )}
          </div>
        )}
      </EntityDrawer>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleConfirm}
        title={`${confirmAction === "approve" ? "Approve" : "Reject"} Verification`}
        description={`Are you sure you want to ${confirmAction} this verification? ${notes ? "Your notes will be saved." : "Consider adding notes for the user."}`}
        confirmText={confirmAction === "approve" ? "Approve" : "Reject"}
        variant={confirmAction === "reject" ? "destructive" : "default"}
      />
    </div>
  )
}
