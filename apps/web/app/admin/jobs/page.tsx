"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/page-header"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SkeletonTable } from "@/components/skeleton-table"
import { EmptyState } from "@/components/empty-state"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { listJobs, retryJob } from "@/lib/repositories/jobs-repo"
import type { JobQueue } from "@/types"
import { Briefcase, RefreshCw } from "lucide-react"

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobQueue[]>([])
  const [loading, setLoading] = useState(true)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [jobToRetry, setJobToRetry] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    loadJobs()
  }, [])

  const loadJobs = async () => {
    setLoading(true)
    try {
      const result = await listJobs()
      setJobs(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load jobs",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = async () => {
    if (!jobToRetry) return

    try {
      await retryJob(jobToRetry)
      toast({
        title: "Success",
        description: "Job queued for retry",
      })
      loadJobs()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to retry job",
        variant: "destructive",
      })
    }
    setConfirmOpen(false)
  }

  return (
    <div>
      <PageHeader
        title="Job Queue"
        description="Monitor background job processing and retry failed tasks"
        actions={
          <Button onClick={loadJobs} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        }
      />

      <Card>
        {loading ? (
          <SkeletonTable rows={10} columns={6} />
        ) : jobs.length === 0 ? (
          <EmptyState icon={Briefcase} title="No jobs found" description="The job queue is empty" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job ID</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="font-mono text-xs">{job.id}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{job.type}</Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={job.status as any} />
                  </TableCell>
                  <TableCell>{job.attempts}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {job.updatedAt ? new Date(job.updatedAt).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell>
                    {job.status === "failed" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setJobToRetry(job.id!)
                          setConfirmOpen(true)
                        }}
                      >
                        Retry
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleRetry}
        title="Retry Job"
        description="Are you sure you want to retry this failed job?"
        confirmText="Retry"
      />
    </div>
  )
}
