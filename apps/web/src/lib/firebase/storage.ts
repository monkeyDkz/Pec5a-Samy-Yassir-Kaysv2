import { ref, uploadBytes, getDownloadURL, listAll, type UploadResult } from "firebase/storage"
import { getFirebaseStorage } from "./client"
import { normalizeFirebaseError } from "./errors"

// Upload file to Storage
// Note: For production, use private Storage paths and implement proper access control via Firebase Rules
export async function uploadFile(path: string, file: File): Promise<string> {
  try {
    const storage = getFirebaseStorage()
    const storageRef = ref(storage, path)
    const result: UploadResult = await uploadBytes(storageRef, file)
    const downloadUrl = await getDownloadURL(result.ref)
    return downloadUrl
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

// Get download URL for a file
export async function getFileDownloadURL(path: string): Promise<string> {
  try {
    const storage = getFirebaseStorage()
    const storageRef = ref(storage, path)
    return await getDownloadURL(storageRef)
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

// List files in a directory (placeholder for verification documents)
export async function listFiles(path: string): Promise<string[]> {
  try {
    const storage = getFirebaseStorage()
    const storageRef = ref(storage, path)
    const result = await listAll(storageRef)
    return result.items.map((item) => item.fullPath)
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}
