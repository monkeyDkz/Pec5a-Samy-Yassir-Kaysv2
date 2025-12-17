import { getDocument, updateDocument } from "@/src/lib/firebase/firestore"
import type { AppConfig } from "@/src/types"

const CONFIG_DOC_ID = "runtime"

// Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
export async function getRuntimeConfig(): Promise<AppConfig | null> {
  return getDocument<AppConfig>("appConfigs", CONFIG_DOC_ID)
}

export async function updateRuntimeConfig(patch: Partial<AppConfig>): Promise<void> {
  await updateDocument<AppConfig>("appConfigs", CONFIG_DOC_ID, patch)
}
