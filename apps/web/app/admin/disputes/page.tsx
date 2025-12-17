"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/page-header"
import { FilterBar, type FilterConfig } from "@/components/filter-bar"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatusBadge } from "@/components/status-badge"
import { EntityDrawer } from "@/components/entity-drawer"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SkeletonTable } from "@/components/skeleton-table"
import { EmptyState } from "@/components/empty-state"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { listDisputes, updateDispute } from "@/lib/repositories/disputes-repo"
import type { Dispute, DisputeStatus } from "@/types"
import { AlertTriangle } from "lucide-react"

const statusFilters: FilterConfig = {
  key: "status",
  label: "Status",
  options: [
    { label: "Open", value: "open" },
    { label: "Investigating", value: "investigating" },
    { label: "Resolved", value: "resolved" },
    { label: "Rejected", value: "rejected" },
  ],
}

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [newStatus, setNewStatus] = useState<DisputeStatus | null>(null)
  const [refundAmount, setRefundAmount] = useState("")
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const { toast } = useToast()

  useEffect(() => {
    loadDisputes()
  }, [filterValues])

  const loadDisputes = async () => {
    setLoading(true)
    try {
      const result = await listDisputes({
        status: filterValues.status as DisputeStatus | "all",
      })
      setDisputes(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load disputes",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async () => {
    if (!selectedDispute || !newStatus) return

    const patch: Partial<Dispute> = {
      status: newStatus,
    }

    if (newStatus === "resolved" && refundAmount) {
      patch.refund = {
        amount: Number.parseFloat(refundAmount),
        processedAt: new Date(),
      }
    }

    try {
      await updateDispute(selectedDispute.id!, patch)
      toast({
        title: "Success",
        description: "Dispute updated successfully",
      })
      loadDisputes()
      setDrawerOpen(false)
      setRefundAmount("")
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update dispute",
        variant: "destructive",
      })
    }
    setConfirmOpen(false)
  }

  return (
    <div>
      <PageHeader title="Disputes" description="Manage customer disputes and issue resolutions" />

      <Card className="p-4 mb-4">
        <FilterBar
          filters={[statusFilters]}
          filterValues={filterValues}
          onFilterChange={(key, value) => setFilterValues((prev) => ({ ...prev, [key]: value }))}
          onClearFilters={() => setFilterValues({})}
        />
      </Card>

      <Card>
        {loading ? (
          <SkeletonTable rows={5} columns={5} />
        ) : disputes.length === 0 ? (
          <EmptyState icon={AlertTriangle} title="No disputes found" description="Try adjusting your filters" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dispute ID</TableHead>
                <TableHead>Order ID</TableHead>
                <TableHead>Opened By</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {disputes.map((dispute) => (
                <TableRow key={dispute.id}>
                  <TableCell className="font-mono text-xs">{dispute.id}</TableCell>
                  <TableCell className="font-mono text-xs">{dispute.orderId}</TableCell>
                  <TableCell className="font-mono text-xs">{dispute.openedBy}</TableCell>
                  <TableCell className="max-w-xs truncate">{dispute.reason}</TableCell>
                  <TableCell>
                    <StatusBadge status={dispute.status} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {dispute.createdAt ? new Date(dispute.createdAt).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedDispute(dispute)
                        setRefundAmount(dispute.refund?.amount?.toString() || "")
                        setDrawerOpen(true)
                      }}
                    >
                      View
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
        title="Dispute Details"
        description="Review and resolve dispute"
      >
        {selectedDispute && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Details</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Dispute ID:</dt>
                  <dd className="font-mono text-xs">{selectedDispute.id}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Order ID:</dt>
                  <dd className="font-mono text-xs">{selectedDispute.orderId}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Opened By:</dt>
                  <dd className="font-mono text-xs">{selectedDispute.openedBy}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Status:</dt>
                  <dd>
                    <StatusBadge status={selectedDispute.status} />
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Created:</dt>
                  <dd>{new Date(selectedDispute.createdAt).toLocaleString()}</dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Reason</h3>
              <p className="text-sm">{selectedDispute.reason}</p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-sm text-muted-foreground">{selectedDispute.description}</p>
            </div>

            {selectedDispute.attachments && selectedDispute.attachments.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Attachments</h3>
                <div className="space-y-2">
                  {selectedDispute.attachments.map((attachment, index) => (
                    <div key={index} className="text-sm p-2 border rounded-md">
                      {attachment}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Update Status</Label>
                <Select
                  defaultValue={selectedDispute.status}
                  onValueChange={(value) => {
                    setNewStatus(value as DisputeStatus)
                    if (value !== "resolved") {
                      setConfirmOpen(true)
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="investigating">Investigating</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {newStatus === "resolved" && (
                <div className="space-y-2">
                  <Label htmlFor="refund">Refund Amount (Optional)</Label>
                  <Input
                    id="refund"
                    type="number"
                    placeholder="0.00"
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                    step="0.01"
                  />
                  <Button onClick={() => setConfirmOpen(true)} className="w-full">
                    Resolve Dispute
                  </Button>
                </div>
              )}
            </div>

            {selectedDispute.refund && (
              <div className="text-sm p-3 bg-muted rounded-md">
                <p className="font-semibold">Refund Issued</p>
                <p className="text-muted-foreground">
                  Amount: ${selectedDispute.refund.amount.toFixed(2)}
                  {selectedDispute.refund.processedAt &&
                    ` on ${new Date(selectedDispute.refund.processedAt).toLocaleDateString()}`}
                </p>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Note: Front-only admin writes are for demo; production must use Cloud Functions
            </p>
          </div>
        )}
      </EntityDrawer>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleUpdateStatus}
        title="Update Dispute Status"
        description={`Are you sure you want to change the dispute status to "${newStatus}"?${
          newStatus === "resolved" && refundAmount ? ` A refund of $${refundAmount} will be processed.` : ""
        }`}
        confirmText="Update"
        variant={newStatus === "rejected" ? "destructive" : "default"}
      />
    </div>
  )
}
