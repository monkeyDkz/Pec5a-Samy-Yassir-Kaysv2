"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import type { User as FirebaseUser } from "firebase/auth"
import { onAuthStateChanged } from "@/src/lib/firebase/auth"
import { getDocument } from "@/src/lib/firebase/firestore"
import type { User } from "@/src/types"

interface AuthContextType {
  user: FirebaseUser | null
  profile: User | null
  loading: boolean
  isAdmin: boolean
  isVerified: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null)
  const [profile, setProfile] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(async (firebaseUser) => {
      setUser(firebaseUser)

      if (firebaseUser) {
        // Fetch user profile from Firestore
        try {
          const userProfile = await getDocument<User>("users", firebaseUser.uid)
          setProfile(userProfile)
        } catch (error) {
          console.error("[v0] Error fetching user profile:", error)
          setProfile(null)
        }
      } else {
        setProfile(null)
      }

      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const isAdmin = profile?.role === "admin"
  const isVerified = profile?.status === "verified" || profile?.verified === true

  return <AuthContext.Provider value={{ user, profile, loading, isAdmin, isVerified }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
