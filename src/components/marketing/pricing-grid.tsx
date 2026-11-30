"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, PhoneCall, Sparkles, Users } from "lucide-react";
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
  COMPARISON_ROWS,
  ORDERED_PLANS,
  VOIP_ADDON_CONFIG,
  type BillingInterval,
} from "@/config/pricing";
import { cn } from "@/lib/utils";

function fireFunnelEvent(payload: {
  eventName: string;
  planTier?: string;
  billingInterval?: BillingInterval;
  sourcePath?: string;
}) {
  fetch("/api/analytics/funnel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}

export function PricingGrid({ showComparison = true }: { showComparison?: boolean }) {
  const [interval, setInterval] = useState<BillingInterval>("month");

  useEffect(() => {
    fireFunnelEvent({
      eventName: "pricing_visit",
      billingInterval: "month",
      sourcePath:
        typeof window !== "undefined" ? window.location.pathname : "/pricing",
    });
  }, []);

  function handleToggle(next: BillingInterval) {
    setInterval(next);
    fireFunnelEvent({
      eventName: "billing_interval_select",
      billingInterval: next,
      sourcePath:
        typeof window !== "undefined" ? window.location.pathname : "/pricing",
    });
  }

  return (
    <div className="space-y-12">
      {/* Monthly / Annual Billing Toggle */}
      <div className="flex flex-col items-center gap-3">
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex items-center rounded-full border border-border bg-muted/60 p-1"
        >
          <button
            type="button"
            onClick={() => handleToggle("month")}
            className={cn(
              "rounded-full px-5 py-2 text-sm font-medium transition-all",
              interval === "month"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Monthly billing
          </button>
          <button
            type="button"
            onClick={() => handleToggle("year")}
            className={cn(
              "rounded-full px-5 py-2 text-sm font-medium transition-all flex items-center gap-2",
              interval === "year"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>Annual billing</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                interval === "year"
                  ? "bg-white/20 text-white"
                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
              )}
            >
              2 months free
            </span>
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          {interval === "year"
            ? "All prices in Canadian Dollars (CAD). Billed annually — save up to CA$198/year (2 months free)."
            : "All prices in Canadian Dollars (CAD). Billed monthly — switch to annual anytime and get 2 months free."}
        </p>
      </div>

      {/* 4-Tier Plan Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {ORDERED_PLANS.map((plan) => {
          const isAnnual = interval === "year";
          const displayPrice =
            plan.priceMonthly === 0
              ? 0
              : isAnnual
                ? plan.priceAnnual
                : plan.priceMonthly;
          const periodLabel =
            plan.priceMonthly === 0
              ? "/forever"
              : isAnnual
                ? "/year"
                : "/month";

          return (
            <Card
              key={plan.tier}
              className={cn(
                "flex flex-col relative transition-all",
                plan.highlighted &&
                  "border-primary shadow-lg ring-2 ring-primary/25"
              )}
            >
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  {plan.badge ? (
                    <Badge
                      variant={plan.highlighted ? "default" : "secondary"}
                      className="text-[11px]"
                    >
                      {plan.highlighted ? (
                        <Sparkles className="mr-1 h-3 w-3" />
                      ) : null}
                      {plan.badge}
                    </Badge>
                  ) : null}
                </div>

                <div className="pt-1">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight">
                      CA${displayPrice}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {periodLabel}
                    </span>
                  </div>
                  {isAnnual && plan.annualSavings > 0 ? (
                    <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Save CA${plan.annualSavings}/year (2 months free)
                    </p>
                  ) : plan.priceMonthly > 0 ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Or CA${plan.priceAnnual}/year CAD (2 months free)
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      No credit card required
                    </p>
                  )}
                </div>

                <CardDescription className="pt-1 leading-relaxed">
                  {plan.description}
                </CardDescription>

                {plan.tier === "business" ? (
                  <div className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs font-medium text-primary flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 shrink-0" />
                    <span>Up to 5 team members included. No per-user fees.</span>
                  </div>
                ) : null}
              </CardHeader>

              <CardContent className="flex-1 space-y-4">
                <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estimates</span>
                    <span className="font-semibold text-foreground">
                      {plan.monthlyEstimateLabel}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">AI drafts</span>
                    <span className="font-semibold text-foreground">
                      {plan.monthlyAiLimit} / month
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Team seats</span>
                    <span className="font-semibold text-foreground">
                      {plan.teamMemberLimit === 1
                        ? "1 user"
                        : `Up to ${plan.teamMemberLimit} users`}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check
                        className="h-4 w-4 text-primary shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                <Link
                  href={`/register?plan=${plan.tier}&interval=${interval}`}
                  className="w-full"
                  onClick={() =>
                    fireFunnelEvent({
                      eventName: "plan_select",
                      planTier: plan.tier,
                      billingInterval: interval,
                      sourcePath:
                        typeof window !== "undefined"
                          ? window.location.pathname
                          : "/pricing",
                    })
                  }
                >
                  <Button
                    variant={plan.highlighted ? "default" : "outline"}
                    className="w-full"
                  >
                    {plan.ctaLabel}
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Premium VoIP Phone System Add-on Banner */}
      <div className="rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/[0.06] via-background to-purple-500/[0.06] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="gap-1">
              <PhoneCall className="h-3 w-3" />
              Premium Add-On
            </Badge>
            <Badge variant="outline">
              Available for Professional &amp; Business
            </Badge>
          </div>
          <h3 className="text-xl font-bold tracking-tight">
            {VOIP_ADDON_CONFIG.name} — +CA${VOIP_ADDON_CONFIG.priceMonthly}/month CAD
          </h3>
          <p className="text-sm text-muted-foreground">
            Add a built-in VoIP business phone system right inside Quoventra —
            complete with call flows, browser dialer, click-to-call, voicemail,
            and 1-click Call-to-AI-Estimate.
          </p>
          <ul className="grid gap-1.5 sm:grid-cols-2 text-xs text-muted-foreground pt-1">
            {VOIP_ADDON_CONFIG.highlights.map((h) => (
              <li key={h} className="flex items-start gap-1.5">
                <Check className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="shrink-0 flex flex-col items-start lg:items-end gap-2">
          <div className="text-2xl font-bold">
            +CA${VOIP_ADDON_CONFIG.priceMonthly}
            <span className="text-sm font-normal text-muted-foreground">
              /mo CAD
            </span>
          </div>
          <Link href="/register?plan=professional">
            <Button>Get Started with Pro + VoIP</Button>
          </Link>
        </div>
      </div>

      {/* Transparent Feature & Usage Comparison Table */}
      {showComparison ? (
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-2xl font-bold tracking-tight">
              Transparent Plan Comparison
            </h2>
            <p className="text-sm text-muted-foreground">
              Every numerical allowance and workflow permission — zero hidden seat fees.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="py-3 px-4 text-left font-semibold">Feature</th>
                  <th className="py-3 px-4 text-center font-semibold">
                    Free (CA$0)
                  </th>
                  <th className="py-3 px-4 text-center font-semibold">
                    Starter ({interval === "year" ? "CA$190/yr" : "CA$19/mo"})
                  </th>
                  <th className="py-3 px-4 text-center font-semibold text-primary">
                    Professional ({interval === "year" ? "CA$490/yr" : "CA$49/mo"})
                  </th>
                  <th className="py-3 px-4 text-center font-semibold">
                    Business ({interval === "year" ? "CA$990/yr" : "CA$99/mo"})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-muted/20">
                    <td className="py-3 px-4 font-medium">{row.feature}</td>
                    <td className="py-3 px-4 text-center text-muted-foreground">
                      {row.free}
                    </td>
                    <td className="py-3 px-4 text-center text-muted-foreground">
                      {row.starter}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-foreground bg-primary/[0.03]">
                      {row.professional}
                    </td>
                    <td className="py-3 px-4 text-center text-muted-foreground">
                      {row.business}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            *Unlimited estimates on Professional and Business are subject to our
            reasonable fair-use policy and monthly AI generation allowances (100
            AI drafts/month on Professional, 300 AI drafts/month on Business).
          </p>
        </div>
      ) : null}
    </div>
  );
}
