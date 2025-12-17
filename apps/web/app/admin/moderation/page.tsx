"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/page-header"
import { FilterBar, type FilterConfig } from "@/components/filter-bar"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatusBadge } from "@/components/status-badge"
import { EntityDrawer } from "@/components/entity-drawer"
import { Button } from "@/components/ui/button"
import { SkeletonTable } from "@/components/skeleton-table"
import { EmptyState } from "@/components/empty-state"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { listModerationQueue, updateModerationItem } from "@/lib/repositories/moderation-repo"
import type { ModerationQueue, ModerationStatus } from "@/types"
import { Flag } from "lucide-react"

const statusFilters: FilterConfig = {
  key: "status",
  label: "Status",
  options: [
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Removed", value: "removed" },
  ],
}

export default function ModerationPage() {
  const [queue, setQueue] = useState<ModerationQueue[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedItem, setSelectedItem] = useState<ModerationQueue | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<ModerationStatus | null>(null)
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const { toast } = useToast()

  useEffect(() => {
    loadQueue()
  }, [filterValues])

  const loadQueue = async () => {
    setLoading(true)
    try {
      const result = await listModerationQueue({
        status: filterValues.status as ModerationStatus | "all",
      })
      setQueue(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load moderation queue",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (status: ModerationStatus) => {
    if (!selectedItem) return

    try {
      await updateModerationItem(selectedItem.id!, status)
      toast({
        title: "Success",
        description: `Item ${status} successfully`,
      })
      loadQueue()
      setDrawerOpen(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : `Failed to ${status} item`,
        variant: "destructive",
      })
    }
    setConfirmOpen(false)
  }

  return (
    <div>
      <PageHeader title="Moderation Queue" description="Review and moderate reported content and activities" />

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
        ) : queue.length === 0 ? (
          <EmptyState icon={Flag} title="No items in queue" description="Try adjusting your filters" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Target Type</TableHead>
                <TableHead>Target ID</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Reports</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queue.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="capitalize">{item.target.type}</TableCell>
                  <TableCell className="font-mono text-xs">{item.target.id}</TableCell>
                  <TableCell className="max-w-xs truncate">{item.reason}</TableCell>
                  <TableCell>
                    <span className="font-semibold">{item.reportCount}</span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedItem(item)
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
        title="Moderation Review"
        description="Review and take action on reported content"
      >
        {selectedItem && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Target Details</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Type:</dt>
                  <dd className="capitalize">{selectedItem.target.type}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">ID:</dt>
                  <dd className="font-mono text-xs">{selectedItem.target.id}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Reports:</dt>
                  <dd className="font-semibold">{selectedItem.reportCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Status:</dt>
                  <dd>
                    <StatusBadge status={selectedItem.status} />
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Reported:</dt>
                  <dd>{new Date(selectedItem.createdAt).toLocaleString()}</dd>
                </div>
                {selectedItem.resolvedAt && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Resolved:</dt>
                    <dd>{new Date(selectedItem.resolvedAt).toLocaleString()}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Report Reason</h3>
              <p className="text-sm">{selectedItem.reason}</p>
            </div>

            {selectedItem.status === "pending" && (
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setConfirmAction("approved")
                    setConfirmOpen(true)
                  }}
                  className="flex-1"
                >
                  Approve
                </Button>
                <Button
                  onClick={() => {
                    setConfirmAction("removed")
                    setConfirmOpen(true)
                  }}
                  variant="destructive"
                  className="flex-1"
                >
                  Remove
                </Button>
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
        onConfirm={() => confirmAction && handleAction(confirmAction)}
        title={`${confirmAction === "approved" ? "Approve" : "Remove"} Content`}
        description={`Are you sure you want to ${confirmAction} this content?`}
        confirmText={confirmAction === "approved" ? "Approve" : "Remove"}
        variant={confirmAction === "removed" ? "destructive" : "default"}
      />
    </div>
  )
}
