import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  ALLOWED_FUNNEL_EVENTS,
  recordFunnelEvent,
} from "@/lib/analytics/funnel";

const eventSchema = z.object({
  eventName: z.enum(ALLOWED_FUNNEL_EVENTS),
  planTier: z.string().max(40).optional(),
  billingInterval: z.enum(["month", "year"]).optional(),
  sourcePath: z.string().max(200).optional(),
});

export async function POST(request: NextRequest) {
  const parsed = eventSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  await recordFunnelEvent({
    eventName: parsed.data.eventName,
    planTier: parsed.data.planTier,
    billingInterval: parsed.data.billingInterval,
    sourcePath: parsed.data.sourcePath,
  });

  return NextResponse.json({ ok: true });
}
