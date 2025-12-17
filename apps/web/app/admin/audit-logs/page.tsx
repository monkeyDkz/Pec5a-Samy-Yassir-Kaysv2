"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/page-header"
import { FilterBar } from "@/components/filter-bar"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EntityDrawer } from "@/components/entity-drawer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SkeletonTable } from "@/components/skeleton-table"
import { EmptyState } from "@/components/empty-state"
import { useToast } from "@/hooks/use-toast"
import { listAuditLogs } from "@/lib/repositories/audit-logs-repo"
import type { AuditLog } from "@/types"
import { FileText } from "lucide-react"

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [searchValue, setSearchValue] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    loadLogs()
  }, [])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const result = await listAuditLogs()
      setLogs(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load audit logs",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const filteredLogs = logs.filter((log) => {
    if (!searchValue) return true
    const search = searchValue.toLowerCase()
    return (
      log.action.toLowerCase().includes(search) ||
      log.actorUid.toLowerCase().includes(search) ||
      log.target?.id?.toLowerCase().includes(search)
    )
  })

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        description="Comprehensive log of all admin actions and system events (append-only)"
      />

      <Card className="p-4 mb-4">
        <FilterBar
          searchPlaceholder="Search by action, actor, or target..."
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          onClearFilters={() => setSearchValue("")}
        />
      </Card>

      <Card>
        {loading ? (
          <SkeletonTable rows={10} columns={5} />
        ) : filteredLogs.length === 0 ? (
          <EmptyState icon={FileText} title="No logs found" description="Try adjusting your search" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm">{new Date(log.createdAt).toLocaleString()}</TableCell>
                  <TableCell className="font-mono text-xs">{log.actorUid}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{log.action}</Badge>
                  </TableCell>
                  <TableCell>
                    {log.target && (
                      <div className="text-xs">
                        <div className="text-muted-foreground">{log.target.type}</div>
                        <div className="font-mono">{log.target.id}</div>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{log.ip || "N/A"}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedLog(log)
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
        title="Audit Log Details"
        description="Event details"
      >
        {selectedLog && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Event Information</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Log ID:</dt>
                  <dd className="font-mono text-xs">{selectedLog.id}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Timestamp:</dt>
                  <dd>{new Date(selectedLog.createdAt).toLocaleString()}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Actor:</dt>
                  <dd className="font-mono text-xs">{selectedLog.actorUid}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Action:</dt>
                  <dd>
                    <Badge variant="outline">{selectedLog.action}</Badge>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">IP Address:</dt>
                  <dd>{selectedLog.ip || "Not recorded"}</dd>
                </div>
              </dl>
            </div>

            {selectedLog.target && (
              <div>
                <h3 className="font-semibold mb-2">Target</h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Type:</dt>
                    <dd className="capitalize">{selectedLog.target.type}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">ID:</dt>
                    <dd className="font-mono text-xs">{selectedLog.target.id}</dd>
                  </div>
                </dl>
              </div>
            )}

            {selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Metadata</h3>
                <pre className="text-xs bg-muted p-3 rounded-md overflow-auto max-h-64">
                  {JSON.stringify(selectedLog.metadata, null, 2)}
                </pre>
              </div>
            )}

            <p className="text-xs text-muted-foreground">Note: Audit logs are append-only and cannot be modified</p>
          </div>
        )}
      </EntityDrawer>
    </div>
  )
}
