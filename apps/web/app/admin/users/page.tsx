"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/src/components/page-header"
import { FilterBar, type FilterConfig } from "@/src/components/filter-bar"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatusBadge } from "@/src/components/status-badge"
import { EntityDrawer } from "@/src/components/entity-drawer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { SkeletonTable } from "@/src/components/skeleton-table"
import { EmptyState } from "@/src/components/empty-state"
import { ConfirmDialog } from "@/src/components/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { listUsers, updateUser } from "@/src/lib/repositories/users-repo"
import type { User, UserRole, UserStatus } from "@/src/types"
import { UsersIcon } from "lucide-react"

const roleFilters: FilterConfig = {
  key: "role",
  label: "Role",
  options: [
    { label: "Client", value: "client" },
    { label: "Merchant", value: "merchant" },
    { label: "Courier", value: "courier" },
    { label: "Admin", value: "admin" },
  ],
}

const statusFilters: FilterConfig = {
  key: "status",
  label: "Status",
  options: [
    { label: "Pending", value: "pending" },
    { label: "Verified", value: "verified" },
    { label: "Rejected", value: "rejected" },
    { label: "Suspended", value: "suspended" },
  ],
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{ type: string; value: string } | null>(null)
  const [searchValue, setSearchValue] = useState("")
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const { toast } = useToast()

  useEffect(() => {
    loadUsers()
  }, [filterValues])

  const loadUsers = async () => {
    setLoading(true)
    try {
      const result = await listUsers({
        role: filterValues.role as UserRole | "all",
        status: filterValues.status as UserStatus | "all",
      })
      setUsers(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load users",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateUser = async (type: string, value: string) => {
    if (!selectedUser) return

    try {
      await updateUser(selectedUser.uid, { [type]: value })
      toast({
        title: "Success",
        description: `User ${type} updated successfully`,
      })
      loadUsers()
      setDrawerOpen(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update user",
        variant: "destructive",
      })
    }
  }

  const openConfirmDialog = (type: string, value: string) => {
    setConfirmAction({ type, value })
    setConfirmOpen(true)
  }

  const handleConfirm = () => {
    if (confirmAction) {
      handleUpdateUser(confirmAction.type, confirmAction.value)
    }
    setConfirmOpen(false)
  }

  const filteredUsers = users.filter((user) => {
    if (!searchValue) return true
    const search = searchValue.toLowerCase()
    return (
      user.email.toLowerCase().includes(search) ||
      user.displayName?.toLowerCase().includes(search) ||
      user.uid.toLowerCase().includes(search)
    )
  })

  return (
    <div>
      <PageHeader title="Users" description="Manage user accounts, roles, and access permissions" />

      <Card className="p-4 mb-4">
        <FilterBar
          searchPlaceholder="Search by email, name, or ID..."
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          filters={[roleFilters, statusFilters]}
          filterValues={filterValues}
          onFilterChange={(key, value) => setFilterValues((prev) => ({ ...prev, [key]: value }))}
          onClearFilters={() => {
            setSearchValue("")
            setFilterValues({})
          }}
        />
      </Card>

      <Card>
        {loading ? (
          <SkeletonTable rows={5} columns={5} />
        ) : filteredUsers.length === 0 ? (
          <EmptyState icon={UsersIcon} title="No users found" description="Try adjusting your search or filters" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.uid}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{user.displayName || "Unnamed"}</div>
                      <div className="text-sm text-muted-foreground">{user.email}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={user.status} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedUser(user)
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
        title="User Details"
        description={selectedUser?.email}
      >
        {selectedUser && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Basic Information</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">User ID:</dt>
                  <dd className="font-mono text-xs">{selectedUser.uid}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Email:</dt>
                  <dd>{selectedUser.email}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Display Name:</dt>
                  <dd>{selectedUser.displayName || "Not set"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Phone:</dt>
                  <dd>{selectedUser.phone || "Not set"}</dd>
                </div>
              </dl>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Change Role</Label>
                <Select defaultValue={selectedUser.role} onValueChange={(value) => openConfirmDialog("role", value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client">Client</SelectItem>
                    <SelectItem value="merchant">Merchant</SelectItem>
                    <SelectItem value="courier">Courier</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Change Status</Label>
                <Select
                  defaultValue={selectedUser.status}
                  onValueChange={(value) => openConfirmDialog("status", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}
      </EntityDrawer>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleConfirm}
        title={`Update User ${confirmAction?.type || ""}`}
        description={`Are you sure you want to change this user's ${confirmAction?.type} to "${confirmAction?.value}"?`}
        confirmText="Update"
        variant={confirmAction?.type === "status" && confirmAction?.value === "suspended" ? "destructive" : "default"}
      />
    </div>
  )
}
