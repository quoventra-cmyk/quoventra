import { getSupabaseAdminClient } from "@/lib/payments/stripe";

export const ALLOWED_FUNNEL_EVENTS = [
  "pricing_visit",
  "billing_interval_select",
  "plan_select",
  "signup_complete",
  "first_estimate",
  "first_pdf",
  "first_invoice",
  "first_email",
  "upgrade_starter",
  "upgrade_professional",
  "upgrade_business",
  "subscription_canceled",
  "public_ai_estimate_generated",
  "migration_request_submitted",
] as const;

export type FunnelEventName = (typeof ALLOWED_FUNNEL_EVENTS)[number];

/**
 * Records a privacy-safe conversion funnel event on the server.
 * Never throws or blocks primary business flows.
 */
export async function recordFunnelEvent(input: {
  eventName: FunnelEventName;
  businessId?: string | null;
  planTier?: string | null;
  billingInterval?: string | null;
  sourcePath?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const admin = getSupabaseAdminClient();
    if (!admin) return;

    await admin.database.from("funnel_events").insert([
      {
        event_name: input.eventName,
        business_id: input.businessId ?? null,
        plan_tier: input.planTier ?? null,
        billing_interval: input.billingInterval ?? null,
        source_path: input.sourcePath ?? null,
        metadata: input.metadata ?? {},
      },
    ]);
  } catch {
    // Analytics must never interrupt user-facing workflows
  }
}
