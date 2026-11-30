import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdminClient } from "@/lib/payments/stripe";

/**
 * Twilio Call Status Callback webhook.
 * Records completed call duration, recording URL, and transcript into voip_call_logs.
 */
export async function POST(request: NextRequest) {
  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const callSid = String(formData.get("CallSid") ?? "").trim();
  const from = String(formData.get("From") ?? "").trim();
  const to = String(formData.get("To") ?? "").trim();
  const rawStatus = String(
    formData.get("DialCallStatus") ?? formData.get("CallStatus") ?? "completed"
  ).toLowerCase();
  const durationSeconds = Number(
    formData.get("DialCallDuration") ?? formData.get("CallDuration") ?? 0
  );
  const recordingUrl = String(formData.get("RecordingUrl") ?? "").trim() || null;
  const transcript = String(formData.get("TranscriptionText") ?? "").trim() || null;

  const statusMap: Record<string, string> = {
    completed: "completed",
    "no-answer": "missed",
    busy: "missed",
    failed: "failed",
    canceled: "missed",
  };
  const mappedStatus = statusMap[rawStatus] ?? "completed";

  const admin = getSupabaseAdminClient();
  if (admin && callSid) {
    const { data: existing } = await admin.database
      .from("voip_call_logs")
      .select("id")
      .eq("provider_call_sid", callSid)
      .maybeSingle();

    if (existing?.id) {
      await admin.database
        .from("voip_call_logs")
        .update({
          status: mappedStatus,
          duration_seconds: Number.isFinite(durationSeconds) ? durationSeconds : 0,
          recording_url: recordingUrl,
          transcript,
        })
        .eq("id", existing.id);
    } else if (to) {
      const { data: numRow } = await admin.database
        .from("voip_numbers")
        .select("business_id")
        .or(`phone_number.eq.${to},phone_number.eq.${from}`)
        .limit(1)
        .maybeSingle();

      if (numRow?.business_id) {
        await admin.database.from("voip_call_logs").insert([
          {
            business_id: numRow.business_id,
            direction: from.startsWith("client:") ? "outbound" : "inbound",
            from_number: from,
            to_number: to,
            status: mappedStatus,
            duration_seconds: Number.isFinite(durationSeconds) ? durationSeconds : 0,
            recording_url: recordingUrl,
            transcript,
            provider_call_sid: callSid,
          },
        ]);
      }
    }
  }

  return NextResponse.json({ ok: true });
}
