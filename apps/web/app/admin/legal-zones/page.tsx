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
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { SkeletonTable } from "@/components/skeleton-table"
import { EmptyState } from "@/components/empty-state"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { listLegalZones, createLegalZone, updateLegalZone, deleteLegalZone } from "@/lib/repositories/legal-zones-repo"
import type { LegalZone } from "@/types"
import { MapPin, Plus, Trash2 } from "lucide-react"

export default function LegalZonesPage() {
  const [zones, setZones] = useState<LegalZone[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedZone, setSelectedZone] = useState<LegalZone | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [zoneToDelete, setZoneToDelete] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: "",
    country: "",
    minAge: 18,
    allowedCategories: "",
    polygonJson: "",
    active: true,
  })

  const { toast } = useToast()

  useEffect(() => {
    loadZones()
  }, [])

  const loadZones = async () => {
    setLoading(true)
    try {
      const result = await listLegalZones()
      setZones(result)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load legal zones",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleOpenDrawer = (zone?: LegalZone) => {
    if (zone) {
      setSelectedZone(zone)
      setIsCreating(false)
      setFormData({
        name: zone.name,
        country: zone.country,
        minAge: zone.minAge,
        allowedCategories: zone.allowedCategories.join(", "),
        polygonJson: JSON.stringify(zone.polygon || zone.bbox || {}, null, 2),
        active: zone.active,
      })
    } else {
      setSelectedZone(null)
      setIsCreating(true)
      setFormData({
        name: "",
        country: "",
        minAge: 18,
        allowedCategories: "",
        polygonJson: "",
        active: true,
      })
    }
    setDrawerOpen(true)
  }

  const handleSave = async () => {
    try {
      let polygonData
      try {
        polygonData = formData.polygonJson ? JSON.parse(formData.polygonJson) : null
      } catch (e) {
        throw new Error("Invalid JSON format for polygon/bbox data")
      }

      const zoneData: Omit<LegalZone, "id"> = {
        name: formData.name,
        country: formData.country,
        minAge: formData.minAge,
        allowedCategories: formData.allowedCategories.split(",").map((c) => c.trim()),
        polygon: Array.isArray(polygonData) ? polygonData : undefined,
        bbox: polygonData && !Array.isArray(polygonData) ? polygonData : undefined,
        active: formData.active,
        updatedAt: new Date(),
      }

      if (isCreating) {
        const id = `zone_${Date.now()}`
        await createLegalZone(id, zoneData)
        toast({
          title: "Success",
          description: "Legal zone created successfully",
        })
      } else if (selectedZone) {
        await updateLegalZone(selectedZone.id!, zoneData)
        toast({
          title: "Success",
          description: "Legal zone updated successfully",
        })
      }

      loadZones()
      setDrawerOpen(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save legal zone",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async () => {
    if (!zoneToDelete) return

    try {
      await deleteLegalZone(zoneToDelete)
      toast({
        title: "Success",
        description: "Legal zone deleted successfully",
      })
      loadZones()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete legal zone",
        variant: "destructive",
      })
    }
    setConfirmOpen(false)
  }

  return (
    <div>
      <PageHeader
        title="Legal Zones"
        description="Manage geographic regions with age restrictions and category allowances"
        actions={
          <Button onClick={() => handleOpenDrawer()}>
            <Plus className="mr-2 h-4 w-4" />
            Add Zone
          </Button>
        }
      />

      <Card>
        {loading ? (
          <SkeletonTable rows={5} columns={5} />
        ) : zones.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No legal zones configured"
            description="Create zones to define age restrictions and allowed categories"
            action={
              <Button onClick={() => handleOpenDrawer()}>
                <Plus className="mr-2 h-4 w-4" />
                Add Zone
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Min Age</TableHead>
                <TableHead>Categories</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {zones.map((zone) => (
                <TableRow key={zone.id}>
                  <TableCell className="font-medium">{zone.name}</TableCell>
                  <TableCell>{zone.country}</TableCell>
                  <TableCell>{zone.minAge}</TableCell>
                  <TableCell className="max-w-xs truncate">{zone.allowedCategories.join(", ")}</TableCell>
                  <TableCell>
                    <Badge variant={zone.active ? "default" : "secondary"}>{zone.active ? "Active" : "Inactive"}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenDrawer(zone)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setZoneToDelete(zone.id!)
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
        title={isCreating ? "Create Legal Zone" : "Edit Legal Zone"}
        description="Configure geographic restrictions and allowed categories"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Zone Name</Label>
            <Input
              id="name"
              placeholder="California Cannabis Zone"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="country">Country</Label>
            <Input
              id="country"
              placeholder="USA"
              value={formData.country}
              onChange={(e) => setFormData((prev) => ({ ...prev, country: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="minAge">Minimum Age</Label>
            <Input
              id="minAge"
              type="number"
              placeholder="18"
              value={formData.minAge}
              onChange={(e) => setFormData((prev) => ({ ...prev, minAge: Number.parseInt(e.target.value) }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="categories">Allowed Categories (comma-separated)</Label>
            <Input
              id="categories"
              placeholder="flower, edibles, concentrate"
              value={formData.allowedCategories}
              onChange={(e) => setFormData((prev) => ({ ...prev, allowedCategories: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="polygon">Polygon/BBox Data (JSON)</Label>
            <Textarea
              id="polygon"
              placeholder='{"ne": {"lat": 42, "lng": -120}, "sw": {"lat": 32, "lng": -124}}'
              value={formData.polygonJson}
              onChange={(e) => setFormData((prev) => ({ ...prev, polygonJson: e.target.value }))}
              rows={6}
              className="font-mono text-xs"
            />
            <p className="text-xs text-muted-foreground">Enter a JSON array for polygon or object for bounding box</p>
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
            {isCreating ? "Create Zone" : "Save Changes"}
          </Button>
        </div>
      </EntityDrawer>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleDelete}
        title="Delete Legal Zone"
        description="Are you sure you want to delete this legal zone? This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  )
}
