import { PLAN_CATALOG, type BillingInterval } from "@/config/pricing";
import { createInsForgeServerClient } from "@/lib/database/server";
import type { SubscriptionTier } from "@/types";

export interface BusinessEntitlements {
  tier: SubscriptionTier;
  planName: string;
  status: string;
  billingInterval: BillingInterval;
  priceMonthlyCents: number;
  priceAnnualCents: number;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  limits: {
    monthlyEstimates: number;
    monthlyAI: number;
    customers: number;
    teamMembers: number;
  };
  usage: {
    estimatesThisMonth: number;
    aiThisMonth: number;
    customersTotal: number;
    teamMembersTotal: number;
  };
  canCreateEstimate: boolean;
  canUseAI: boolean;
  canAddCustomer: boolean;
  canAddTeamMember: boolean;
  allowEmailDelivery: boolean;
  allowInvoiceConversion: boolean;
  invoiceConversionLevel: "none" | "basic" | "advanced";
  allowClientApprovalLinks: boolean;
  allowRevisionRequests: boolean;
  allowPaymentTracking: boolean;
  allowCustomBranding: boolean;
  allowAutomation: boolean;
  showViralBranding: boolean;
  showAds: boolean;
  voipEligible: boolean;
  voipAddonActive: boolean;
  allowVoip: boolean;
  voipMinuteLimit: number;
  voipMinutesUsedThisMonth: number;
}

/**
 * Centralized subscription entitlement resolver.
 * Combines live Supabase subscription status & plan limits with the canonical
 * PLAN_CATALOG permissions. Never trusts frontend-supplied subscription state.
 */
export async function getBusinessEntitlements(
  businessId: string
): Promise<BusinessEntitlements> {
  const insforge = await createInsForgeServerClient();

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const monthStartIso = monthStart.toISOString();

  const [
    { data: businessRow },
    { data: subRow },
    { data: freePlan },
    { data: estRows },
    { data: aiRows },
    { data: custRows },
    { data: memberRows },
  ] = await Promise.all([
    insforge.database
      .from("businesses")
      .select("owner_id")
      .eq("id", businessId)
      .maybeSingle(),
    insforge.database
      .from("subscriptions")
      .select(
        "tier, status, billing_interval, current_period_end, cancel_at_period_end, voip_addon_active, voip_monthly_minute_limit, plan:subscription_plans(*)"
      )
      .eq("business_id", businessId)
      .maybeSingle(),
    insforge.database
      .from("subscription_plans")
      .select("*")
      .eq("tier", "free")
      .maybeSingle(),
    insforge.database
      .from("estimates")
      .select("id")
      .eq("business_id", businessId)
      .gte("created_at", monthStartIso),
    insforge.database
      .from("ai_usage_records")
      .select("id")
      .eq("business_id", businessId)
      .gte("created_at", monthStartIso),
    insforge.database
      .from("customers")
      .select("id")
      .eq("business_id", businessId),
    insforge.database
      .from("business_members")
      .select("id")
      .eq("business_id", businessId),
  ]);

  const activeStatuses = new Set(["active", "trialing"]);
  const isPaidActive =
    subRow && activeStatuses.has(String(subRow.status)) && subRow.tier !== "free";

  const rawPlan = (
    isPaidActive && subRow?.plan ? subRow.plan : freePlan
  ) as {
    tier?: SubscriptionTier;
    name?: string;
    price_monthly_cents?: number;
    price_annual_cents?: number;
    monthly_estimate_limit?: number;
    monthly_ai_limit?: number;
    customer_limit?: number;
    team_member_limit?: number;
    allow_custom_branding?: boolean;
    allow_automation?: boolean;
    show_ads?: boolean;
  } | null;

  const tier: SubscriptionTier = rawPlan?.tier ?? "free";
  const catalog = PLAN_CATALOG[tier] ?? PLAN_CATALOG.free;
  const billingInterval: BillingInterval =
    subRow?.billing_interval === "year" ? "year" : "month";

  const limits = {
    monthlyEstimates:
      rawPlan?.monthly_estimate_limit ?? catalog.monthlyEstimateLimit,
    monthlyAI: rawPlan?.monthly_ai_limit ?? catalog.monthlyAiLimit,
    customers: rawPlan?.customer_limit ?? catalog.customerLimit,
    teamMembers: rawPlan?.team_member_limit ?? catalog.teamMemberLimit,
  };

  const usage = {
    estimatesThisMonth: estRows?.length ?? 0,
    aiThisMonth: aiRows?.length ?? 0,
    customersTotal: custRows?.length ?? 0,
    teamMembersTotal: memberRows?.length ?? 0,
  };

  if (businessRow?.owner_id) {
    const { data: adminRow } = await insforge.database
      .from("admin_users")
      .select("is_active")
      .eq("user_id", businessRow.owner_id)
      .eq("is_active", true)
      .maybeSingle();

    if (adminRow?.is_active) {
      return {
        tier: "business",
        planName: "Admin All-Access",
        status: "active",
        billingInterval: "year",
        priceMonthlyCents: 0,
        priceAnnualCents: 0,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        limits: {
          monthlyEstimates: 999999,
          monthlyAI: 999999,
          customers: 999999,
          teamMembers: 999999,
        },
        usage,
        canCreateEstimate: true,
        canUseAI: true,
        canAddCustomer: true,
        canAddTeamMember: true,
        allowEmailDelivery: true,
        allowInvoiceConversion: true,
        invoiceConversionLevel: "advanced",
        allowClientApprovalLinks: true,
        allowRevisionRequests: true,
        allowPaymentTracking: true,
        allowCustomBranding: true,
        allowAutomation: true,
        showViralBranding: false,
        showAds: false,
        voipEligible: true,
        voipAddonActive: true,
        allowVoip: true,
        voipMinuteLimit: 999999,
        voipMinutesUsedThisMonth: 0,
      };
    }
  }

  const allowCustomBranding =
    rawPlan?.allow_custom_branding ?? catalog.allowCustomBranding;
  const allowAutomation = rawPlan?.allow_automation ?? catalog.allowAutomation;
  const voipEligible = tier === "professional" || tier === "business";
  const voipAddonActive = Boolean(
    (subRow as { voip_addon_active?: boolean } | null)?.voip_addon_active
  );
  const voipMinuteLimit =
    Number(
      (subRow as { voip_monthly_minute_limit?: number } | null)
        ?.voip_monthly_minute_limit
    ) || 500;

  let voipMinutesUsedThisMonth = 0;
  if (voipEligible && voipAddonActive) {
    const { data: callRows } = await insforge.database
      .from("voip_call_logs")
      .select("duration_seconds")
      .eq("business_id", businessId)
      .gte("created_at", monthStartIso);
    const totalSecs = (callRows ?? []).reduce(
      (sum, r) => sum + Number((r as { duration_seconds?: number }).duration_seconds ?? 0),
      0
    );
    voipMinutesUsedThisMonth = Math.ceil(totalSecs / 60);
  }

  return {
    tier,
    planName: rawPlan?.name ?? catalog.name,
    status: subRow?.status ?? "active",
    billingInterval,
    priceMonthlyCents: rawPlan?.price_monthly_cents ?? catalog.priceMonthlyCents,
    priceAnnualCents: rawPlan?.price_annual_cents ?? catalog.priceAnnualCents,
    currentPeriodEnd: subRow?.current_period_end ?? null,
    cancelAtPeriodEnd: Boolean(subRow?.cancel_at_period_end),
    limits,
    usage,
    canCreateEstimate: usage.estimatesThisMonth < limits.monthlyEstimates,
    canUseAI: usage.aiThisMonth < limits.monthlyAI,
    canAddCustomer: usage.customersTotal < limits.customers,
    canAddTeamMember: usage.teamMembersTotal < limits.teamMembers,
    allowEmailDelivery: catalog.allowEmailDelivery,
    allowInvoiceConversion: catalog.allowInvoiceConversion,
    invoiceConversionLevel: catalog.invoiceConversionLevel,
    allowClientApprovalLinks: catalog.allowClientApprovalLinks,
    allowRevisionRequests: catalog.allowRevisionRequests,
    allowPaymentTracking: catalog.allowPaymentTracking,
    allowCustomBranding,
    allowAutomation,
    showViralBranding: !allowCustomBranding,
    showAds: rawPlan?.show_ads ?? catalog.showAds,
    voipEligible,
    voipAddonActive,
    allowVoip: voipEligible && voipAddonActive,
    voipMinuteLimit,
    voipMinutesUsedThisMonth,
  };
}
