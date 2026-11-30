"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CreditCard,
  ExternalLink,
  Loader2,
  PhoneCall,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  PLAN_CATALOG,
  VOIP_ADDON_CONFIG,
  type BillingInterval,
} from "@/config/pricing";
import { cn } from "@/lib/utils";
import type { BusinessEntitlements } from "@/services/subscriptions/entitlements";
import type { SubscriptionTier } from "@/types";

export interface PlanRecord {
  id: string;
  tier: SubscriptionTier;
  name: string;
  price_monthly_cents: number;
  price_annual_cents?: number | null;
  monthly_estimate_limit: number;
  monthly_ai_limit: number;
  customer_limit: number;
  team_member_limit: number;
  allow_custom_branding: boolean;
  allow_automation: boolean;
}

export function SubscriptionManager({
  stripeConfigured,
  entitlements,
  plans,
  checkoutStatus,
}: {
  stripeConfigured: boolean;
  entitlements: BusinessEntitlements;
  plans: PlanRecord[];
  checkoutStatus?: string;
}) {
  const [billingInterval, setBillingInterval] = useState<BillingInterval>(
    entitlements.billingInterval ?? "month"
  );
  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout(tier: SubscriptionTier) {
    if (tier === "free") return;
    setError(null);
    setLoadingTier(tier);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier, interval: billingInterval }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setError(json.error ?? "Unable to start Stripe Checkout.");
        return;
      }
      window.location.href = json.url;
    } finally {
      setLoadingTier(null);
    }
  }

  async function handleVoipAddonCheckout() {
    setError(null);
    setLoadingTier("voip_addon");
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addon: "voip" }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setError(json.error ?? "Unable to start VoIP Add-on Checkout.");
        return;
      }
      window.location.href = json.url;
    } finally {
      setLoadingTier(null);
    }
  }

  async function handlePortal() {
    setError(null);
    setOpeningPortal(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setError(json.error ?? "Unable to open Stripe Customer Portal.");
        return;
      }
      window.location.href = json.url;
    } finally {
      setOpeningPortal(false);
    }
  }

  const usageMeters = [
    {
      label: "Monthly Estimates",
      used: entitlements.usage.estimatesThisMonth,
      limit: entitlements.limits.monthlyEstimates,
      remaining: Math.max(
        0,
        entitlements.limits.monthlyEstimates -
          entitlements.usage.estimatesThisMonth
      ),
    },
    {
      label: "Monthly AI Drafts",
      used: entitlements.usage.aiThisMonth,
      limit: entitlements.limits.monthlyAI,
      remaining: Math.max(
        0,
        entitlements.limits.monthlyAI - entitlements.usage.aiThisMonth
      ),
    },
    {
      label: "Customers",
      used: entitlements.usage.customersTotal,
      limit: entitlements.limits.customers,
      remaining: Math.max(
        0,
        entitlements.limits.customers - entitlements.usage.customersTotal
      ),
    },
    {
      label: "Team Members",
      used: entitlements.usage.teamMembersTotal,
      limit: entitlements.limits.teamMembers,
      remaining: Math.max(
        0,
        entitlements.limits.teamMembers - entitlements.usage.teamMembersTotal
      ),
    },
  ];

  const currentPriceLabel =
    entitlements.billingInterval === "year" && entitlements.priceAnnualCents > 0
      ? `CA$${(entitlements.priceAnnualCents / 100).toFixed(0)}/year CAD`
      : `CA$${(entitlements.priceMonthlyCents / 100).toFixed(0)}/month CAD`;

  return (
    <div className="space-y-6">
      {!stripeConfigured ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Stripe billing keys not configured</p>
            <p className="text-xs mt-1">
              Set <code className="font-mono">STRIPE_SECRET_KEY</code>,{" "}
              <code className="font-mono">NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code>,
              and <code className="font-mono">STRIPE_WEBHOOK_SECRET</code> to
              enable live Stripe Checkout and Customer Portal sessions.
            </p>
          </div>
        </div>
      ) : null}

      {checkoutStatus === "success" ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          Checkout completed! Your subscription status synchronizes
          automatically via verified Stripe webhooks.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {/* Current Plan & Remaining Monthly Usage */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">
                Current Plan: {entitlements.planName}
              </CardTitle>
              <Badge
                variant={
                  entitlements.status === "active" ? "success" : "warning"
                }
                className="capitalize"
              >
                {entitlements.status.replace("_", " ")}
              </Badge>
            </div>
            <CardDescription>
              {currentPriceLabel}
              {entitlements.currentPeriodEnd
                ? ` • Renews ${new Date(entitlements.currentPeriodEnd).toLocaleDateString()}`
                : ""}
              {entitlements.cancelAtPeriodEnd
                ? " • Cancels at period end"
                : ""}
            </CardDescription>
          </div>
          {entitlements.tier !== "free" ? (
            <Button
              type="button"
              variant="outline"
              onClick={handlePortal}
              disabled={openingPortal}
            >
              {openingPortal ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ExternalLink className="h-4 w-4" />
              )}
              Manage Billing
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {usageMeters.map((m) => {
              const pct = Math.min(100, Math.round((m.used / m.limit) * 100));
              const isHigh = pct >= 85;
              return (
                <div
                  key={m.label}
                  className="rounded-lg border border-border p-3 space-y-2"
                >
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{m.label}</span>
                    <span className="font-semibold">
                      {m.used} / {m.limit}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn(
                        "h-full transition-all",
                        isHigh ? "bg-amber-500" : "bg-primary"
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {m.remaining} remaining
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Billing Interval Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Choose or Upgrade Your Plan</h2>
          <p className="text-xs text-muted-foreground">
            {billingInterval === "year"
              ? "Annual billing selected — get 2 months free, billed once per year."
              : "Monthly billing selected — switch to annual anytime for 2 months free."}
          </p>
        </div>
        <div className="inline-flex items-center rounded-full border border-border bg-muted/60 p-1 self-start">
          <button
            type="button"
            onClick={() => setBillingInterval("month")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-medium transition-all",
              billingInterval === "month"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingInterval("year")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-medium transition-all flex items-center gap-1.5",
              billingInterval === "year"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>Annual</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                billingInterval === "year"
                  ? "bg-white/20 text-white"
                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
              )}
            >
              2 mo free
            </span>
          </button>
        </div>
      </div>

      {/* Available Plans */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const catalog = PLAN_CATALOG[plan.tier] ?? PLAN_CATALOG.free;
          const isCurrent =
            plan.tier === entitlements.tier &&
            (plan.tier === "free" ||
              billingInterval === entitlements.billingInterval);
          const annualCents =
            plan.price_annual_cents && plan.price_annual_cents > 0
              ? plan.price_annual_cents
              : catalog.priceAnnualCents;
          const displayPrice =
            plan.tier === "free"
              ? 0
              : billingInterval === "year"
                ? Math.round(annualCents / 100)
                : Math.round(plan.price_monthly_cents / 100);

          return (
            <Card
              key={plan.id}
              className={cn(
                "flex flex-col",
                catalog.highlighted && "border-primary ring-1 ring-primary/25",
                isCurrent && "bg-primary/[0.02]"
              )}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{plan.name}</CardTitle>
                  {isCurrent ? (
                    <Badge>Current</Badge>
                  ) : catalog.highlighted ? (
                    <Badge variant="secondary">
                      <Sparkles className="mr-1 h-3 w-3" />
                      Recommended
                    </Badge>
                  ) : null}
                </div>
                <div className="pt-1 flex items-baseline gap-1">
                  <span className="text-2xl font-bold">CA${displayPrice}</span>
                  <span className="text-xs text-muted-foreground">
                    {plan.tier === "free"
                      ? "/forever"
                      : billingInterval === "year"
                        ? "/year CAD"
                        : "/month CAD"}
                  </span>
                </div>
                {billingInterval === "year" && catalog.annualSavings > 0 ? (
                  <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    Save CA${catalog.annualSavings}/year
                  </p>
                ) : null}
                {plan.tier === "business" ? (
                  <p className="text-[11px] font-medium text-primary flex items-center gap-1 pt-1">
                    <Users className="h-3 w-3" />
                    Up to 5 team members included. No per-user fees.
                  </p>
                ) : null}
              </CardHeader>
              <CardContent className="flex-1 space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    {catalog.monthlyEstimateLabel} estimates
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>{plan.monthly_ai_limit} AI drafts / month</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    {catalog.allowEmailDelivery
                      ? "Email delivery included"
                      : "PDF download only"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    {catalog.allowClientApprovalLinks
                      ? "Client approvals & payment tracking"
                      : catalog.allowInvoiceConversion
                        ? "Standard invoice conversion"
                        : "Estimates & PDFs"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    Up to {plan.team_member_limit} team member
                    {plan.team_member_limit > 1 ? "s" : ""}
                  </span>
                </div>
              </CardContent>
              <CardFooter>
                {plan.tier === "free" ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled
                  >
                    {isCurrent ? "Active Plan" : "Free Tier"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    className="w-full"
                    variant={isCurrent ? "outline" : "default"}
                    disabled={isCurrent || loadingTier === plan.tier}
                    onClick={() => handleCheckout(plan.tier)}
                  >
                    {loadingTier === plan.tier ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    {isCurrent
                      ? "Current Plan"
                      : billingInterval === "year"
                        ? `Upgrade Annual (CA$${displayPrice}/yr)`
                        : `Upgrade to ${plan.name}`}
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
      {/* Premium VoIP Phone Add-on Card */}
      <Card className="border-primary/30 bg-primary/[0.02]">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-primary" />
                {VOIP_ADDON_CONFIG.name}
              </CardTitle>
              <Badge variant={entitlements.allowVoip ? "success" : "secondary"}>
                {entitlements.allowVoip
                  ? "Active"
                  : `+CA$${VOIP_ADDON_CONFIG.priceMonthly}/mo CAD`}
              </Badge>
            </div>
            <CardDescription>
              Built-in browser dialer, custom call flows, voicemail, missed-call
              SMS, and 500 voice minutes/month. Available for Professional &amp;
              Business plans.
            </CardDescription>
          </div>

          <div className="shrink-0">
            {entitlements.allowVoip ? (
              <a href="/dashboard/phone">
                <Button variant="outline">Open VoIP Phone System</Button>
              </a>
            ) : entitlements.voipEligible ? (
              <Button
                type="button"
                disabled={loadingTier === "voip_addon"}
                onClick={handleVoipAddonCheckout}
              >
                {loadingTier === "voip_addon" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <PhoneCall className="h-4 w-4" />
                )}
                Add VoIP Phone (+CA${VOIP_ADDON_CONFIG.priceMonthly}/mo)
              </Button>
            ) : (
              <Button type="button" variant="outline" disabled>
                Requires Professional or Business
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
