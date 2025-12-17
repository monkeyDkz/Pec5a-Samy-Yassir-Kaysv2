import { queryDocuments, updateDocument, orderBy, limit } from "@/src/lib/firebase/firestore"
import type { JobQueue, JobStatus } from "@/src/types"

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function listJobs(): Promise<JobQueue[]> {
  return queryDocuments<JobQueue>("jobQueue", [orderBy("createdAt", "desc"), limit(100)])
}

export async function updateJobStatus(id: string, status: JobStatus, lastError?: string): Promise<void> {
  await updateDocument<JobQueue>("jobQueue", id, {
    status,
    lastError,
    updatedAt: new Date(),
  })
}

export async function retryJob(id: string): Promise<void> {
  await updateDocument<JobQueue>("jobQueue", id, {
    status: "pending",
    attempts: 0,
    lastError: undefined,
    updatedAt: new Date(),
  })
}
