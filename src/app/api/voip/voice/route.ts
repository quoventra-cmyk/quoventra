import { type NextRequest } from "next/server";
import { getPublicEnv, getServerEnv } from "@/config/env";
import { getSupabaseAdminClient } from "@/lib/payments/stripe";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Twilio Programmable Voice TwiML webhook.
 * Handles both outbound browser-dialer calls and inbound business call flows.
 */
export async function POST(request: NextRequest) {
  const formData = await request.formData().catch(() => null);
  const to = String(formData?.get("To") ?? "").trim();
  const from = String(formData?.get("From") ?? "").trim();
  const env = getServerEnv();
  const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const statusCallback = `${appUrl}/api/voip/status`;

  // Outbound call initiated from browser softphone
  if (from.startsWith("client:") && to) {
    const callerId = env.TWILIO_DEFAULT_CALLER_ID?.trim() || from;
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Dial callerId="${escapeXml(callerId)}" record="record-from-answer-dual" action="${escapeXml(statusCallback)}">
    <Number statusCallback="${escapeXml(statusCallback)}" statusCallbackEvent="completed">${escapeXml(to)}</Number>
  </Dial>
</Response>`;
    return new Response(twiml, {
      status: 200,
      headers: { "Content-Type": "text/xml" },
    });
  }

  // Inbound call: look up matching business number & call flow
  let greeting = "Thank you for calling. Please hold while we connect your call.";
  let disclosure = "This call may be recorded for quality and estimating accuracy.";
  let recordCalls = true;
  let forwardTo: string | null = null;
  let voicemailGreeting =
    "We are currently assisting another customer. Please leave your name, number, and project details after the tone.";

  const admin = getSupabaseAdminClient();
  if (admin && to) {
    const { data: numRow } = await admin.database
      .from("voip_numbers")
      .select("business_id")
      .eq("phone_number", to)
      .eq("status", "active")
      .maybeSingle();

    if (numRow?.business_id) {
      const { data: flow } = await admin.database
        .from("voip_call_flows")
        .select("*")
        .eq("business_id", numRow.business_id)
        .maybeSingle();

      if (flow) {
        greeting = flow.greeting_text || greeting;
        disclosure = flow.recording_disclosure || disclosure;
        recordCalls = Boolean(flow.record_calls);
        forwardTo = flow.forward_to_number || null;
        voicemailGreeting = flow.voicemail_greeting || voicemailGreeting;
      }
    }
  }

  const recordAttr = recordCalls ? ' record="record-from-answer-dual"' : "";
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${escapeXml(greeting)}</Say>
  ${recordCalls ? `<Say voice="Polly.Joanna">${escapeXml(disclosure)}</Say>` : ""}
  ${
    forwardTo
      ? `<Dial${recordAttr} timeout="20" action="${escapeXml(statusCallback)}"><Number>${escapeXml(forwardTo)}</Number></Dial>`
      : ""
  }
  <Say voice="Polly.Joanna">${escapeXml(voicemailGreeting)}</Say>
  <Record maxLength="120" transcribe="true" action="${escapeXml(statusCallback)}" />
</Response>`;

  return new Response(twiml, {
    status: 200,
    headers: { "Content-Type": "text/xml" },
  });
}
