import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getServerEnv, isTwilioConfigured } from "@/config/env";
import { getActiveBusinessContext, getCurrentAuthUser } from "@/lib/auth/session";
import { getBusinessEntitlements } from "@/services/subscriptions/entitlements";

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

/**
 * Generates a Twilio Voice Access Token (JWT HS256) without requiring the
 * heavy twilio Node SDK bundle on serverless routes.
 */
function signTwilioVoiceJwt(params: {
  accountSid: string;
  apiKey: string;
  apiSecret: string;
  twimlAppSid: string;
  identity: string;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { typ: "JWT", alg: "HS256", cty: "twilio-fpa;v=1" };
  const payload = {
    jti: `${params.apiKey}-${now}`,
    iss: params.apiKey,
    sub: params.accountSid,
    iat: now,
    exp: now + 3600,
    grants: {
      identity: params.identity,
      voice: {
        incoming: { allow: true },
        outgoing: { application_sid: params.twimlAppSid },
      },
    },
  };

  const encodedHeader = base64Url(JSON.stringify(header));
  const encodedPayload = base64Url(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", params.apiSecret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest();

  return `${encodedHeader}.${encodedPayload}.${base64Url(sig)}`;
}

export async function POST() {
  const user = await getCurrentAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const context = await getActiveBusinessContext(user.id);
  if (!context) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const entitlements = await getBusinessEntitlements(context.business.id);
  if (!entitlements.allowVoip) {
    return NextResponse.json(
      {
        error:
          "Quoventra Phone Add-on (+CA$29/mo CAD on Professional or Business) is required.",
      },
      { status: 403 }
    );
  }

  if (entitlements.voipMinutesUsedThisMonth >= entitlements.voipMinuteLimit) {
    return NextResponse.json(
      {
        error: `Monthly VoIP allowance (${entitlements.voipMinuteLimit} minutes) reached for this billing cycle.`,
      },
      { status: 429 }
    );
  }

  if (!isTwilioConfigured()) {
    return NextResponse.json({
      configured: false,
      message:
        "Twilio credentials are not connected yet. Add TWILIO_ACCOUNT_SID, TWILIO_API_KEY, TWILIO_API_SECRET, and TWILIO_TWIML_APP_SID to enable live PSTN calling.",
    });
  }

  const env = getServerEnv();
  const identity = `biz_${context.business.id}_usr_${user.id}`;
  const token = signTwilioVoiceJwt({
    accountSid: env.TWILIO_ACCOUNT_SID!.trim(),
    apiKey: env.TWILIO_API_KEY!.trim(),
    apiSecret: env.TWILIO_API_SECRET!.trim(),
    twimlAppSid: env.TWILIO_TWIML_APP_SID!.trim(),
    identity,
  });

  return NextResponse.json({
    configured: true,
    token,
    identity,
    minutesRemaining: Math.max(
      0,
      entitlements.voipMinuteLimit - entitlements.voipMinutesUsedThisMonth
    ),
  });
}
