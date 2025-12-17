"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StatusBadge } from "@/components/status-badge"
import { TimelineStepper, type TimelineStep } from "@/components/timeline-stepper"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { getOrder, updateOrderStatus } from "@/lib/repositories/orders-repo"
import type { Order, OrderStatus } from "@/types"
import { ArrowLeft } from "lucide-react"

export default function OrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [newStatus, setNewStatus] = useState<OrderStatus | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    loadOrder()
  }, [params.id])

  const loadOrder = async () => {
    setLoading(true)
    try {
      const result = await getOrder(params.id as string)
      setOrder(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load order",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async () => {
    if (!order || !newStatus) return

    try {
      await updateOrderStatus(order.id!, newStatus)
      toast({
        title: "Success",
        description: "Order status updated successfully",
      })
      loadOrder()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update order status",
        variant: "destructive",
      })
    }
    setConfirmOpen(false)
  }

  const getTimelineSteps = (): TimelineStep[] => {
    if (!order) return []

    const statusOrder: OrderStatus[] = [
      "pending",
      "confirmed",
      "preparing",
      "ready",
      "picked_up",
      "delivering",
      "delivered",
    ]

    const currentIndex = statusOrder.indexOf(order.status)

    return statusOrder.map((status, index) => ({
      label: status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      date: order.timeline?.[status],
      completed: index <= currentIndex && order.status !== "cancelled",
      current: index === currentIndex,
    }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    )
  }

  if (!order) {
    return (
      <div>
        <PageHeader title="Order Not Found" />
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">The order you're looking for does not exist.</p>
            <Button onClick={() => router.push("/admin/orders")} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Orders
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={`Order ${order.id}`}
        actions={
          <Button variant="outline" onClick={() => router.push("/admin/orders")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        }
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Order Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Status</span>
              <StatusBadge status={order.status} />
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Client ID</span>
              <span className="font-mono text-xs">{order.clientId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Shop ID</span>
              <span className="font-mono text-xs">{order.shopId}</span>
            </div>
            {order.courierId && (
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Courier ID</span>
                <span className="font-mono text-xs">{order.courierId}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Created</span>
              <span className="text-sm">{new Date(order.createdAt).toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Subtotal</span>
              <span className="text-sm">
                {order.amount.currency} {order.amount.subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Delivery</span>
              <span className="text-sm">
                {order.amount.currency} {order.amount.delivery.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-lg pt-2 border-t">
              <span>Total</span>
              <span>
                {order.amount.currency} {order.amount.total.toFixed(2)}
              </span>
            </div>
            {order.paymentId && (
              <div className="flex justify-between pt-2">
                <span className="text-sm text-muted-foreground">Payment ID</span>
                <span className="font-mono text-xs">{order.paymentId}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Order Items</CardTitle>
            <CardDescription>{order.items.length} item(s) in this order</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {order.items.map((item, index) => (
                <div key={index} className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <span className="font-mono text-xs">{item.productId}</span>
                    <p className="text-sm text-muted-foreground">Quantity: {item.quantity}</p>
                  </div>
                  <span className="font-semibold">
                    {order.amount.currency} {item.price.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Order Timeline</CardTitle>
            <CardDescription>Track the progress of this order</CardDescription>
          </CardHeader>
          <CardContent>
            <TimelineStepper steps={getTimelineSteps()} orientation="horizontal" />
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Admin Actions</CardTitle>
            <CardDescription>Override order status (use with caution)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Update Order Status</Label>
                <Select
                  value={order.status}
                  onValueChange={(value) => {
                    setNewStatus(value as OrderStatus)
                    setConfirmOpen(true)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="preparing">Preparing</SelectItem>
                    <SelectItem value="ready">Ready</SelectItem>
                    <SelectItem value="picked_up">Picked Up</SelectItem>
                    <SelectItem value="delivering">Delivering</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground">
                Note: Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleUpdateStatus}
        title="Update Order Status"
        description={`Are you sure you want to change the order status to "${newStatus?.replace(/_/g, " ")}"?`}
        confirmText="Update Status"
        variant={newStatus === "cancelled" ? "destructive" : "default"}
      />
    </div>
  )
}
