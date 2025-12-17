import type React from "react"
import { RoleGate } from "@/src/components/role-gate"
import { AdminAppShell } from "@/src/components/admin-app-shell"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGate>
      <AdminAppShell>{children}</AdminAppShell>
    </RoleGate>
  )
}
