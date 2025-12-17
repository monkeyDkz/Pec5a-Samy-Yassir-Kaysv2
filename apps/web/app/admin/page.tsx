import { PageHeader } from "@/src/components/page-header"
import { KpiCard } from "@/src/components/kpi-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, ShoppingBag, AlertTriangle, ShieldCheck } from "lucide-react"

export default function AdminOverviewPage() {
  // Front-only admin writes are for demo; production must use Firestore Rules + Cloud Functions for sensitive operations
  // In production, these KPIs would be fetched from the metrics collection

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Monitor key metrics and recent activity across the GreenDrop platform"
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Total Users" value="1,234" icon={Users} trend={{ value: 12, isPositive: true }} />
        <KpiCard title="Active Orders" value="56" icon={ShoppingBag} trend={{ value: -5, isPositive: false }} />
        <KpiCard title="Open Disputes" value="3" icon={AlertTriangle} />
        <KpiCard title="Pending Verifications" value="8" icon={ShieldCheck} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest system events and admin actions</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Activity chart placeholder - integrate with audit logs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Platform Health</CardTitle>
            <CardDescription>System status and performance metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Health metrics placeholder - integrate with metrics collection
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
