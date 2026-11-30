"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveBusinessContext, requireAuthUser } from "@/lib/auth/session";
import { createInsForgeServerClient } from "@/lib/database/server";
import { getBusinessEntitlements } from "@/services/subscriptions/entitlements";

const callFlowSchema = z.object({
  greetingText: z.string().trim().min(5).max(500),
  recordCalls: z.boolean(),
  recordingDisclosure: z.string().trim().max(300),
  businessHoursEnabled: z.boolean(),
  businessHoursStart: z.string().regex(/^\d{2}:\d{2}$/),
  businessHoursEnd: z.string().regex(/^\d{2}:\d{2}$/),
  ringStrategy: z.enum(["browser_first", "simultaneous", "forward_mobile"]),
  forwardToNumber: z.string().trim().max(30).optional(),
  voicemailEnabled: z.boolean(),
  voicemailGreeting: z.string().trim().max(500),
  missedCallSmsEnabled: z.boolean(),
  missedCallSmsText: z.string().trim().max(320),
});

const logCallSchema = z.object({
  customerId: z.string().uuid().optional().nullable(),
  contactName: z.string().trim().max(160).optional(),
  toNumber: z.string().trim().min(5, "Enter a valid phone number.").max(30),
  direction: z.enum(["inbound", "outbound"]).default("outbound"),
  durationSeconds: z.coerce.number().int().nonnegative().default(0),
  status: z
    .enum([
      "initiated",
      "ringing",
      "in_progress",
      "completed",
      "missed",
      "voicemail",
      "failed",
    ])
    .default("completed"),
  notes: z.string().trim().max(4000).optional(),
});

export async function saveCallFlowAction(
  input: z.infer<typeof callFlowSchema>
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireAuthUser();
  const context = await getActiveBusinessContext(user.id);
  if (!context) return { ok: false, error: "Unauthorized" };

  const entitlements = await getBusinessEntitlements(context.business.id);
  if (!entitlements.allowVoip) {
    return {
      ok: false,
      error:
        "Built-in VoIP Call Flows require the Quoventra Phone Add-on (+CA$29/mo CAD on Professional or Business).",
    };
  }

  const parsed = callFlowSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid call flow settings.",
    };
  }

  const d = parsed.data;
  const insforge = await createInsForgeServerClient();

  const { data: existing } = await insforge.database
    .from("voip_call_flows")
    .select("id")
    .eq("business_id", context.business.id)
    .maybeSingle();

  const payload = {
    greeting_text: d.greetingText,
    record_calls: d.recordCalls,
    recording_disclosure: d.recordingDisclosure,
    business_hours_enabled: d.businessHoursEnabled,
    business_hours_start: d.businessHoursStart,
    business_hours_end: d.businessHoursEnd,
    ring_strategy: d.ringStrategy,
    forward_to_number: d.forwardToNumber || null,
    voicemail_enabled: d.voicemailEnabled,
    voicemail_greeting: d.voicemailGreeting,
    missed_call_sms_enabled: d.missedCallSmsEnabled,
    missed_call_sms_text: d.missedCallSmsText,
  };

  const { error } = existing?.id
    ? await insforge.database
        .from("voip_call_flows")
        .update(payload)
        .eq("business_id", context.business.id)
    : await insforge.database.from("voip_call_flows").insert([
        {
          business_id: context.business.id,
          ...payload,
        },
      ]);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/phone");
  return { ok: true };
}

export async function logVoipCallAction(
  input: z.infer<typeof logCallSchema>
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireAuthUser();
  const context = await getActiveBusinessContext(user.id);
  if (!context) return { ok: false, error: "Unauthorized" };

  const entitlements = await getBusinessEntitlements(context.business.id);
  if (!entitlements.allowVoip) {
    return {
      ok: false,
      error:
        "Built-in VoIP Dialer requires the Quoventra Phone Add-on (+CA$29/mo CAD on Professional or Business).",
    };
  }

  const parsed = logCallSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid call details.",
    };
  }

  const d = parsed.data;
  const insforge = await createInsForgeServerClient();

  const { error } = await insforge.database.from("voip_call_logs").insert([
    {
      business_id: context.business.id,
      customer_id: d.customerId ?? null,
      user_id: user.id,
      direction: d.direction,
      from_number: context.business.phone ?? "Browser Dialer",
      to_number: d.toNumber,
      contact_name: d.contactName || null,
      status: d.status,
      duration_seconds: d.durationSeconds,
      notes: d.notes || null,
    },
  ]);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/phone");
  return { ok: true };
}
