"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { getRuntimeConfig, updateRuntimeConfig } from "@/lib/repositories/config-repo"
import type { AppConfig } from "@/types"

export default function ConfigPage() {
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadConfig()
  }, [])

  const loadConfig = async () => {
    setLoading(true)
    try {
      const result = await getRuntimeConfig()
      if (result) {
        setConfig(result)
      } else {
        // Initialize default config if none exists
        setConfig({
          features: {},
          stripeMode: "test",
          trackingIntervalSec: 30,
          maxOrderLocs: 50,
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load configuration",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!config) return

    setSaving(true)
    try {
      await updateRuntimeConfig(config)
      toast({
        title: "Success",
        description: "Configuration updated successfully",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update configuration",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const toggleFeature = (key: string) => {
    if (!config) return
    setConfig({
      ...config,
      features: {
        ...config.features,
        [key]: !config.features[key],
      },
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    )
  }

  if (!config) {
    return (
      <div>
        <PageHeader title="Configuration" />
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Failed to load configuration</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Configuration" description="Manage application settings and feature flags" />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Feature Flags</CardTitle>
            <CardDescription>Enable or disable platform features</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: "realTimeTracking", label: "Real-time Order Tracking" },
              { key: "liveChat", label: "Live Chat Support" },
              { key: "kycVerification", label: "KYC Verification" },
              { key: "ageVerification", label: "Age Verification" },
              { key: "multiPayment", label: "Multiple Payment Methods" },
              { key: "loyaltyProgram", label: "Loyalty Program" },
              { key: "scheduling", label: "Scheduled Deliveries" },
              { key: "subscriptions", label: "Subscription Orders" },
            ].map((feature) => (
              <div key={feature.key} className="flex items-center justify-between">
                <Label htmlFor={feature.key}>{feature.label}</Label>
                <Switch
                  id={feature.key}
                  checked={config.features[feature.key] || false}
                  onCheckedChange={() => toggleFeature(feature.key)}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Settings</CardTitle>
            <CardDescription>Configure payment provider options</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="stripeMode">Stripe Mode</Label>
              <Select
                value={config.stripeMode}
                onValueChange={(value: "test" | "live") => setConfig({ ...config, stripeMode: value })}
              >
                <SelectTrigger id="stripeMode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="test">Test Mode</SelectItem>
                  <SelectItem value="live">Live Mode</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Use test mode for development and live mode for production
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tracking Settings</CardTitle>
            <CardDescription>Configure real-time tracking parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="trackingInterval">Tracking Update Interval (seconds)</Label>
              <Input
                id="trackingInterval"
                type="number"
                value={config.trackingIntervalSec}
                onChange={(e) => setConfig({ ...config, trackingIntervalSec: Number.parseInt(e.target.value) || 30 })}
                min={5}
                max={300}
              />
              <p className="text-xs text-muted-foreground">How often courier locations are updated (5-300 seconds)</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxOrderLocs">Max Order Locations Stored</Label>
              <Input
                id="maxOrderLocs"
                type="number"
                value={config.maxOrderLocs}
                onChange={(e) => setConfig({ ...config, maxOrderLocs: Number.parseInt(e.target.value) || 50 })}
                min={10}
                max={1000}
              />
              <p className="text-xs text-muted-foreground">Maximum number of location points stored per order</p>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={loadConfig}>
            Reset
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        <Card className="border-amber-500/50 bg-amber-500/10">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">
              Note: Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for
              sensitive operations
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
