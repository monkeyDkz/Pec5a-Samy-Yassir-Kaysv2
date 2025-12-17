"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/page-header"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { EntityDrawer } from "@/components/entity-drawer"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { SkeletonTable } from "@/components/skeleton-table"
import { EmptyState } from "@/components/empty-state"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { listPromotions, createPromotion, updatePromotion, deletePromotion } from "@/lib/repositories/promotions-repo"
import type { Promotion } from "@/types"
import { Tags, Plus, Trash2 } from "lucide-react"

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [promoToDelete, setPromoToDelete] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    code: "",
    scope: "global" as "global" | "shop" | "user",
    type: "percentage" as "percentage" | "fixed",
    value: 0,
    minTotal: 0,
    startsAt: "",
    endsAt: "",
    usageLimit: 0,
    active: true,
  })

  const { toast } = useToast()

  useEffect(() => {
    loadPromotions()
  }, [])

  const loadPromotions = async () => {
    setLoading(true)
    try {
      const result = await listPromotions()
      setPromotions(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load promotions",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleOpenDrawer = (promotion?: Promotion) => {
    if (promotion) {
      setSelectedPromotion(promotion)
      setIsCreating(false)
      setFormData({
        code: promotion.code,
        scope: promotion.scope,
        type: promotion.type,
        value: promotion.value,
        minTotal: promotion.minTotal || 0,
        startsAt: new Date(promotion.startsAt).toISOString().slice(0, 16),
        endsAt: new Date(promotion.endsAt).toISOString().slice(0, 16),
        usageLimit: promotion.usageLimit || 0,
        active: promotion.active,
      })
    } else {
      setSelectedPromotion(null)
      setIsCreating(true)
      setFormData({
        code: "",
        scope: "global",
        type: "percentage",
        value: 0,
        minTotal: 0,
        startsAt: "",
        endsAt: "",
        usageLimit: 0,
        active: true,
      })
    }
    setDrawerOpen(true)
  }

  const handleSave = async () => {
    try {
      const promoData: Omit<Promotion, "id"> = {
        code: formData.code.toUpperCase(),
        scope: formData.scope,
        type: formData.type,
        value: formData.value,
        minTotal: formData.minTotal || undefined,
        startsAt: new Date(formData.startsAt),
        endsAt: new Date(formData.endsAt),
        usageLimit: formData.usageLimit || undefined,
        usedCount: 0,
        active: formData.active,
      }

      if (isCreating) {
        const id = `promo_${Date.now()}`
        await createPromotion(id, promoData)
        toast({
          title: "Success",
          description: "Promotion created successfully",
        })
      } else if (selectedPromotion) {
        await updatePromotion(selectedPromotion.id!, promoData)
        toast({
          title: "Success",
          description: "Promotion updated successfully",
        })
      }

      loadPromotions()
      setDrawerOpen(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save promotion",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async () => {
    if (!promoToDelete) return

    try {
      await deletePromotion(promoToDelete)
      toast({
        title: "Success",
        description: "Promotion deleted successfully",
      })
      loadPromotions()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete promotion",
        variant: "destructive",
      })
    }
    setConfirmOpen(false)
  }

  return (
    <div>
      <PageHeader
        title="Promotions"
        description="Manage discount codes and promotional campaigns"
        actions={
          <Button onClick={() => handleOpenDrawer()}>
            <Plus className="mr-2 h-4 w-4" />
            Create Promotion
          </Button>
        }
      />

      <Card>
        {loading ? (
          <SkeletonTable rows={5} columns={7} />
        ) : promotions.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="No promotions created"
            description="Create promotional codes to offer discounts"
            action={
              <Button onClick={() => handleOpenDrawer()}>
                <Plus className="mr-2 h-4 w-4" />
                Create Promotion
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Usage</TableHead>
                <TableHead>Valid Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {promotions.map((promo) => (
                <TableRow key={promo.id}>
                  <TableCell className="font-mono font-semibold">{promo.code}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {promo.type}
                    </Badge>
                  </TableCell>
                  <TableCell>{promo.type === "percentage" ? `${promo.value}%` : `$${promo.value}`}</TableCell>
                  <TableCell>
                    {promo.usedCount} {promo.usageLimit ? `/ ${promo.usageLimit}` : ""}
                  </TableCell>
                  <TableCell className="text-sm">
                    {new Date(promo.startsAt).toLocaleDateString()} - {new Date(promo.endsAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Badge variant={promo.active ? "default" : "secondary"}>
                      {promo.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenDrawer(promo)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setPromoToDelete(promo.id!)
                          setConfirmOpen(true)
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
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
        title={isCreating ? "Create Promotion" : "Edit Promotion"}
        description="Configure promotional discount code"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">Promo Code</Label>
            <Input
              id="code"
              placeholder="SUMMER25"
              value={formData.code}
              onChange={(e) => setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="scope">Scope</Label>
              <Select
                value={formData.scope}
                onValueChange={(value: any) => setFormData((prev) => ({ ...prev, scope: value }))}
              >
                <SelectTrigger id="scope">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="global">Global</SelectItem>
                  <SelectItem value="shop">Shop</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
              <Select
                value={formData.type}
                onValueChange={(value: any) => setFormData((prev) => ({ ...prev, type: value }))}
              >
                <SelectTrigger id="type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage</SelectItem>
                  <SelectItem value="fixed">Fixed Amount</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="value">Value</Label>
              <Input
                id="value"
                type="number"
                placeholder={formData.type === "percentage" ? "10" : "5.00"}
                value={formData.value}
                onChange={(e) => setFormData((prev) => ({ ...prev, value: Number.parseFloat(e.target.value) }))}
                step={formData.type === "percentage" ? "1" : "0.01"}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="minTotal">Min Order Total</Label>
              <Input
                id="minTotal"
                type="number"
                placeholder="0.00"
                value={formData.minTotal}
                onChange={(e) => setFormData((prev) => ({ ...prev, minTotal: Number.parseFloat(e.target.value) }))}
                step="0.01"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="startsAt">Starts At</Label>
            <Input
              id="startsAt"
              type="datetime-local"
              value={formData.startsAt}
              onChange={(e) => setFormData((prev) => ({ ...prev, startsAt: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="endsAt">Ends At</Label>
            <Input
              id="endsAt"
              type="datetime-local"
              value={formData.endsAt}
              onChange={(e) => setFormData((prev) => ({ ...prev, endsAt: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="usageLimit">Usage Limit (0 = unlimited)</Label>
            <Input
              id="usageLimit"
              type="number"
              placeholder="0"
              value={formData.usageLimit}
              onChange={(e) => setFormData((prev) => ({ ...prev, usageLimit: Number.parseInt(e.target.value) }))}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="active">Active</Label>
            <Switch
              id="active"
              checked={formData.active}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, active: checked }))}
            />
          </div>

          <Button onClick={handleSave} className="w-full">
            {isCreating ? "Create Promotion" : "Save Changes"}
          </Button>
        </div>
      </EntityDrawer>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleDelete}
        title="Delete Promotion"
        description="Are you sure you want to delete this promotion? This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  )
}
