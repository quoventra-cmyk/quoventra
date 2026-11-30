import {
  AdminPlansManager,
  type AdminPlanRow,
} from "@/components/admin/admin-plans-manager";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PLAN_CATALOG } from "@/config/pricing";
import { createInsForgeServerClient } from "@/lib/database/server";
import { requirePlatformAdmin } from "@/lib/permissions/admin";
import type { SubscriptionTier } from "@/types";

export default async function AdminSubscriptionsPage() {
  await requirePlatformAdmin();
  const insforge = await createInsForgeServerClient();

  const [
    { data: plans },
    { data: subscriptions },
    { data: funnelRows },
    { data: aiRows },
  ] = await Promise.all([
    insforge.database
      .from("subscription_plans")
      .select(
        "id, tier, name, price_monthly_cents, monthly_estimate_limit, monthly_ai_limit, customer_limit, team_member_limit"
      )
      .order("price_monthly_cents", { ascending: true }),
    insforge.database
      .from("subscriptions")
      .select("id, tier, status, billing_interval, business:businesses(name)")
      .order("created_at", { ascending: false })
      .limit(200),
    insforge.database
      .from("funnel_events")
      .select("event_name, plan_tier, billing_interval")
      .order("created_at", { ascending: false })
      .limit(1000),
    insforge.database
      .from("ai_usage_records")
      .select("id, estimated_cost_usd")
      .limit(1000),
  ]);

  const subs = subscriptions ?? [];
  const activeSubs = subs.filter((s) =>
    ["active", "trialing"].includes(String(s.status))
  );
  const paidSubs = activeSubs.filter((s) => s.tier !== "free");
  const canceledSubs = subs.filter((s) => s.status === "canceled");

  // Compute MRR & ARR from active paid subscriptions
  const mrr = paidSubs.reduce((sum, s) => {
    const tier = s.tier as SubscriptionTier;
    const cat = PLAN_CATALOG[tier] ?? PLAN_CATALOG.free;
    const isAnnual =
      (s as { billing_interval?: string }).billing_interval === "year";
    return sum + (isAnnual ? cat.priceAnnual / 12 : cat.priceMonthly);
  }, 0);
  const arr = mrr * 12;

  const freeToPaidRate =
    subs.length > 0 ? Math.round((paidSubs.length / subs.length) * 100) : 0;
  const churnRate =
    subs.length > 0 ? Math.round((canceledSubs.length / subs.length) * 100) : 0;

  const totalAiCost = (aiRows ?? []).reduce(
    (sum, r) => sum + Number((r as { estimated_cost_usd?: number }).estimated_cost_usd ?? 0),
    0
  );
  const aiCount = aiRows?.length ?? 0;
  const aiCostPerEstimate = aiCount > 0 ? totalAiCost / aiCount : 0;

  // Aggregate funnel counts
  const eventCounts = new Map<string, number>();
  for (const row of funnelRows ?? []) {
    const name = String(row.event_name);
    eventCounts.set(name, (eventCounts.get(name) ?? 0) + 1);
  }

  const funnelMetrics = [
    { label: "Pricing Visits", value: eventCounts.get("pricing_visit") ?? 0 },
    { label: "Plan Selections", value: eventCounts.get("plan_select") ?? 0 },
    {
      label: "Free AI Samples",
      value: eventCounts.get("public_ai_estimate_generated") ?? 0,
    },
    {
      label: "Migration Requests",
      value: eventCounts.get("migration_request_submitted") ?? 0,
    },
    { label: "PDF Downloads", value: eventCounts.get("first_pdf") ?? 0 },
    { label: "Invoices Created", value: eventCounts.get("first_invoice") ?? 0 },
    {
      label: "Pro Upgrades",
      value: eventCounts.get("upgrade_professional") ?? 0,
    },
    {
      label: "Business Upgrades",
      value: eventCounts.get("upgrade_business") ?? 0,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Subscription, Revenue &amp; Conversion Funnel
        </h1>
        <p className="text-sm text-muted-foreground">
          Monitor MRR/ARR, conversion rates, AI unit economics, and active
          tenant subscriptions.
        </p>
      </div>

      {/* Revenue & Conversion KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Monthly Recurring Revenue (MRR)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">CA${mrr.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              ARR: CA${arr.toFixed(2)} CAD / year
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Free-to-Paid Conversion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{freeToPaidRate}%</p>
            <p className="text-xs text-muted-foreground mt-1">
              {paidSubs.length} paid of {subs.length} total workspaces
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Cancellation / Churn Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{churnRate}%</p>
            <p className="text-xs text-muted-foreground mt-1">
              {canceledSubs.length} canceled subscription(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              AI Cost / Estimate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              ${aiCostPerEstimate.toFixed(4)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {aiCount} AI generations (${totalAiCost.toFixed(2)} total)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Acquisition Funnel Events */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Acquisition &amp; Subscription Funnel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {funnelMetrics.map((m) => (
              <div
                key={m.label}
                className="rounded-lg border border-border px-3 py-2.5 flex items-center justify-between"
              >
                <span className="text-xs text-muted-foreground">{m.label}</span>
                <span className="text-sm font-bold">{m.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <AdminPlansManager plans={(plans ?? []) as AdminPlanRow[]} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Recent Business Subscriptions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border text-sm">
            {subs.slice(0, 50).map((s) => {
              const biz = s.business as { name?: string } | null;
              const interval =
                (s as { billing_interval?: string }).billing_interval ?? "month";
              return (
                <div
                  key={s.id}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <span className="font-medium">
                    {biz?.name ?? "Unknown Business"}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {s.tier}
                    </Badge>
                    {s.tier !== "free" ? (
                      <Badge variant="secondary" className="text-[11px]">
                        {interval === "year" ? "Annual" : "Monthly"}
                      </Badge>
                    ) : null}
                    <Badge variant="secondary" className="capitalize">
                      {s.status}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
