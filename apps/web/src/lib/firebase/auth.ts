import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  type User,
} from "firebase/auth"
import { getFirebaseAuth } from "./client"
import { normalizeFirebaseError } from "./errors"

// Sign in with email and password
export async function signInEmail(email: string, password: string): Promise<User> {
  try {
    const auth = getFirebaseAuth()
    const result = await signInWithEmailAndPassword(auth, email, password)
    return result.user
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

// Sign in with Google
export async function signInGoogle(): Promise<User> {
  try {
    const auth = getFirebaseAuth()
    const provider = new GoogleAuthProvider()
    const result = await signInWithPopup(auth, provider)
    return result.user
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

// Sign out
export async function signOut(): Promise<void> {
  try {
    const auth = getFirebaseAuth()
    await firebaseSignOut(auth)
  } catch (error) {
    throw new Error(normalizeFirebaseError(error))
  }
}

// Listen to auth state changes
export function onAuthStateChanged(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth()
  return firebaseOnAuthStateChanged(auth, callback)
}
