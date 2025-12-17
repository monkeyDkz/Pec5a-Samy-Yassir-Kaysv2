// Normalize Firebase errors to user-friendly messages
export function normalizeFirebaseError(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code

    switch (code) {
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "Invalid email or password"
      case "auth/email-already-in-use":
        return "Email already in use"
      case "auth/weak-password":
        return "Password is too weak"
      case "auth/invalid-email":
        return "Invalid email address"
      case "auth/operation-not-allowed":
        return "This sign-in method is not enabled"
      case "auth/popup-closed-by-user":
        return "Sign-in popup was closed"
      case "auth/cancelled-popup-request":
        return "Sign-in cancelled"
      case "permission-denied":
        return "You do not have permission to perform this action"
      case "not-found":
        return "Resource not found"
      case "already-exists":
        return "Resource already exists"
      case "failed-precondition":
        return "Operation failed - please try again"
      case "unavailable":
        return "Service temporarily unavailable"
      default:
        return "An error occurred. Please try again."
    }
  }

  if (error instanceof Error) {
    return error.message
  }

  return "An unexpected error occurred"
}
