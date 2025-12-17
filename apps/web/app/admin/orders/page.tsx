"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { FilterBar, type FilterConfig } from "@/components/filter-bar"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { SkeletonTable } from "@/components/skeleton-table"
import { EmptyState } from "@/components/empty-state"
import { useToast } from "@/hooks/use-toast"
import { listOrders } from "@/lib/repositories/orders-repo"
import type { Order, OrderStatus } from "@/types"
import { ShoppingBag, ExternalLink } from "lucide-react"

const statusFilters: FilterConfig = {
  key: "status",
  label: "Status",
  options: [
    { label: "Pending", value: "pending" },
    { label: "Confirmed", value: "confirmed" },
    { label: "Preparing", value: "preparing" },
    { label: "Ready", value: "ready" },
    { label: "Picked Up", value: "picked_up" },
    { label: "Delivering", value: "delivering" },
    { label: "Delivered", value: "delivered" },
    { label: "Cancelled", value: "cancelled" },
  ],
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [searchValue, setSearchValue] = useState("")
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const { toast } = useToast()

  useEffect(() => {
    loadOrders()
  }, [filterValues])

  const loadOrders = async () => {
    setLoading(true)
    try {
      const result = await listOrders({
        status: filterValues.status as OrderStatus | "all",
      })
      setOrders(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load orders",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const filteredOrders = orders.filter((order) => {
    if (!searchValue) return true
    const search = searchValue.toLowerCase()
    return (
      order.id?.toLowerCase().includes(search) ||
      order.clientId.toLowerCase().includes(search) ||
      order.shopId.toLowerCase().includes(search)
    )
  })

  return (
    <div>
      <PageHeader title="Orders" description="View and manage all platform orders" />

      <Card className="p-4 mb-4">
        <FilterBar
          searchPlaceholder="Search by order ID, client ID, or shop ID..."
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          filters={[statusFilters]}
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
          <SkeletonTable rows={5} columns={6} />
        ) : filteredOrders.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="No orders found" description="Try adjusting your search or filters" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Shop</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs">{order.id}</TableCell>
                  <TableCell className="font-mono text-xs">{order.clientId}</TableCell>
                  <TableCell className="font-mono text-xs">{order.shopId}</TableCell>
                  <TableCell>
                    <span className="font-semibold">
                      {order.amount.currency} {order.amount.total.toFixed(2)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={order.status} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/admin/orders/${order.id}`}>
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}
