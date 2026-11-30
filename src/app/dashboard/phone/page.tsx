import { redirect } from "next/navigation";
import {
  PhoneWorkspace,
  type VoipCallFlowRecord,
  type VoipCallLogRecord,
  type VoipCustomerOption,
} from "@/components/voip/phone-workspace";
import { isTwilioConfigured } from "@/config/env";
import { getActiveBusinessContext, requireAuthUser } from "@/lib/auth/session";
import { createInsForgeServerClient } from "@/lib/database/server";
import { getBusinessEntitlements } from "@/services/subscriptions/entitlements";

const DEFAULT_FLOW: VoipCallFlowRecord = {
  greeting_text:
    "Thank you for calling. Please hold while we connect your call.",
  record_calls: true,
  recording_disclosure:
    "This call may be recorded for quality and estimating accuracy.",
  business_hours_enabled: true,
  business_hours_start: "08:00",
  business_hours_end: "18:00",
  ring_strategy: "browser_first",
  forward_to_number: null,
  voicemail_enabled: true,
  voicemail_greeting:
    "We are currently assisting another customer. Please leave your name, number, and project details after the tone.",
  missed_call_sms_enabled: true,
  missed_call_sms_text:
    "Sorry we missed your call! Reply with your project details and we will prepare an estimate for you.",
};

export default async function DashboardPhonePage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const user = await requireAuthUser();
  const context = await getActiveBusinessContext(user.id);
  if (!context) {
    redirect("/dashboard/onboarding");
  }

  const { checkout } = await searchParams;
  const insforge = await createInsForgeServerClient();

  const [entitlements, { data: flowRow }, { data: logRows }, { data: custRows }] =
    await Promise.all([
      getBusinessEntitlements(context.business.id),
      insforge.database
        .from("voip_call_flows")
        .select("*")
        .eq("business_id", context.business.id)
        .maybeSingle(),
      insforge.database
        .from("voip_call_logs")
        .select(
          "id, direction, from_number, to_number, contact_name, status, duration_seconds, notes, transcript, created_at"
        )
        .eq("business_id", context.business.id)
        .order("created_at", { ascending: false })
        .limit(50),
      insforge.database
        .from("customers")
        .select("id, full_name, phone")
        .eq("business_id", context.business.id)
        .order("full_name", { ascending: true })
        .limit(200),
    ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          VoIP Phone System &amp; Call Flows
        </h1>
        <p className="text-sm text-muted-foreground">
          Built-in browser dialer, call routing, voicemail, and Call-to-AI-Estimate
          for{" "}
          <span className="font-medium text-foreground">
            {context.business.name}
          </span>
          .
        </p>
      </div>

      <PhoneWorkspace
        entitlements={entitlements}
        twilioConfigured={isTwilioConfigured()}
        initialFlow={(flowRow as VoipCallFlowRecord | null) ?? DEFAULT_FLOW}
        initialLogs={(logRows ?? []) as VoipCallLogRecord[]}
        customers={(custRows ?? []) as VoipCustomerOption[]}
        checkoutStatus={checkout}
      />
    </div>
  );
}
