import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/config/env";
import { recordFunnelEvent } from "@/lib/analytics/funnel";
import { getSupabaseAdminClient } from "@/lib/payments/stripe";

const MAX_FREE_GENERATIONS_PER_DAY = 2;

// In-memory burst protection fallback (complements DB-backed daily cap)
const memoryBuckets = new Map<string, { count: number; date: string }>();

const requestSchema = z.object({
  jobDescription: z
    .string()
    .trim()
    .min(15, "Describe the job in at least 15 characters.")
    .max(2000),
  trade: z.string().trim().max(80).default("General Contracting"),
  hourlyRate: z
    .union([z.coerce.number().positive().max(1000), z.literal(""), z.undefined()])
    .optional(),
});

export interface PublicEstimateDraft {
  projectTitle: string;
  scopeSummary: string;
  items: Array<{
    name: string;
    category: "labour" | "material" | "equipment" | "permit" | "other";
    description: string;
    estimatedQuantity: number;
    unit: string;
    unitPrice: number | null;
    lineTotal: number | null;
    pricingNote: string;
  }>;
  assumptions: string[];
  missingInformation: string[];
  humanReviewNotice: string;
}

function getClientIpHash(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return crypto.createHash("sha256").update(`quoventra-public-ai:${ip}`).digest("hex");
}

async function checkAndIncrementUsage(ipHash: string): Promise<{
  allowed: boolean;
  used: number;
  remaining: number;
}> {
  const today = new Date().toISOString().slice(0, 10);

  // Check DB-backed rate limit first
  const admin = getSupabaseAdminClient();
  if (admin) {
    try {
      const { data: existing } = await admin.database
        .from("public_ai_usage")
        .select("id, generation_count")
        .eq("ip_hash", ipHash)
        .eq("usage_date", today)
        .maybeSingle();

      const currentCount = Number(existing?.generation_count ?? 0);
      if (currentCount >= MAX_FREE_GENERATIONS_PER_DAY) {
        return { allowed: false, used: currentCount, remaining: 0 };
      }

      if (existing?.id) {
        await admin.database
          .from("public_ai_usage")
          .update({
            generation_count: currentCount + 1,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
      } else {
        await admin.database.from("public_ai_usage").insert([
          {
            ip_hash: ipHash,
            usage_date: today,
            generation_count: 1,
          },
        ]);
      }

      const nextCount = currentCount + 1;
      return {
        allowed: true,
        used: nextCount,
        remaining: Math.max(0, MAX_FREE_GENERATIONS_PER_DAY - nextCount),
      };
    } catch {
      // Fall back to in-memory limiter if table not yet migrated
    }
  }

  const bucket = memoryBuckets.get(ipHash);
  const current = bucket && bucket.date === today ? bucket.count : 0;
  if (current >= MAX_FREE_GENERATIONS_PER_DAY) {
    return { allowed: false, used: current, remaining: 0 };
  }
  const next = current + 1;
  memoryBuckets.set(ipHash, { count: next, date: today });
  return {
    allowed: true,
    used: next,
    remaining: Math.max(0, MAX_FREE_GENERATIONS_PER_DAY - next),
  };
}

function buildFallbackDraft(
  jobDescription: string,
  trade: string,
  hourlyRate: number | null
): PublicEstimateDraft {
  const laborHours = 6;
  return {
    projectTitle: `${trade} Project Estimate Draft`,
    scopeSummary: jobDescription.slice(0, 280),
    items: [
      {
        name: `${trade} Installation & Field Labor`,
        category: "labour",
        description: "Primary site preparation, installation, and testing labor.",
        estimatedQuantity: laborHours,
        unit: "hour",
        unitPrice: hourlyRate,
        lineTotal: hourlyRate != null ? Number((hourlyRate * laborHours).toFixed(2)) : null,
        pricingNote:
          hourlyRate != null
            ? "Calculated using your entered hourly rate."
            : "Enter your saved business hourly rate — Quoventra never invents pricing.",
      },
      {
        name: "Core Job Materials & Consumables",
        category: "material",
        description: "Primary materials, fasteners, and supplies required for the scope.",
        estimatedQuantity: 1,
        unit: "lot",
        unitPrice: null,
        lineTotal: null,
        pricingNote: "Enter your supplier/catalog material price.",
      },
      {
        name: "Site Cleanup & Disposal",
        category: "other",
        description: "Debris removal and final walkthrough inspection.",
        estimatedQuantity: 1,
        unit: "job",
        unitPrice: null,
        lineTotal: null,
        pricingNote: "Confirm disposal or dump fees before sending.",
      },
    ],
    assumptions: [
      "Standard site access during normal business hours.",
      "Existing underlying structure/utilities meet current local code.",
    ],
    missingInformation: [
      "Exact measurements, square footage, or fixture count.",
      "Local sales tax rate and applicable municipal permit fees.",
      "Saved material unit prices from your vendor catalog.",
      "Required project timeline and disposal requirements.",
    ],
    humanReviewNotice:
      "AI draft only — verify quantities, enter your actual labor/material prices, and confirm taxes & permits before sending to a customer.",
  };
}

export async function POST(request: NextRequest) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 }
    );
  }

  const ipHash = getClientIpHash(request);
  const quota = await checkAndIncrementUsage(ipHash);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        ok: false,
        limitReached: true,
        remaining: 0,
        error:
          "You've reached today's 2 free sample estimates. Create your free Quoventra account to save estimates, configure your own pricing catalog, and manage customers.",
      },
      { status: 429 }
    );
  }

  const { jobDescription, trade } = parsed.data;
  const hourlyRate =
    typeof parsed.data.hourlyRate === "number" && parsed.data.hourlyRate > 0
      ? parsed.data.hourlyRate
      : null;

  const env = getServerEnv();
  let draft: PublicEstimateDraft | null = null;

  if (env.OPENROUTER_API_KEY?.trim()) {
    try {
      const systemPrompt = `You are Quoventra's contractor estimating assistant.
Convert a plain-language job description into a structured JSON estimate draft.
STRICT RULES:
1. NEVER invent or guess labor or material dollar prices.
2. If the user supplied an hourly rate (${hourlyRate != null ? `$${hourlyRate}/hour` : "none supplied"}), you may apply ONLY that exact hourly rate to labour items and calculate lineTotal = estimatedQuantity * unitPrice. For all other items (and all items if no rate was supplied), set unitPrice to null and lineTotal to null.
3. Always flag missing taxes, permits, measurements, labor rates, and material pricing in missingInformation.
4. Return ONLY valid JSON matching:
{
  "projectTitle": string,
  "scopeSummary": string,
  "items": [{ "name": string, "category": "labour"|"material"|"equipment"|"permit"|"other", "description": string, "estimatedQuantity": number, "unit": string, "unitPrice": number|null, "lineTotal": number|null, "pricingNote": string }],
  "assumptions": string[],
  "missingInformation": string[],
  "humanReviewNotice": string
}`;

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.OPENROUTER_API_KEY.trim()}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://www.quoventraa.com",
          "X-Title": "Quoventra Public AI Estimate Generator",
        },
        body: JSON.stringify({
          model: env.OPENROUTER_MODEL || "openai/gpt-4o-mini",
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: `Trade: ${trade}\nUser Hourly Rate: ${hourlyRate != null ? `$${hourlyRate}/hr` : "Not provided"}\nJob Description: ${jobDescription}`,
            },
          ],
        }),
      });

      if (response.ok) {
        const json = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = json.choices?.[0]?.message?.content;
        if (content) {
          const parsedDraft = JSON.parse(content) as PublicEstimateDraft;
          if (parsedDraft?.projectTitle && Array.isArray(parsedDraft.items)) {
            // Enforce rule: never allow invented prices when no hourly rate was given
            parsedDraft.items = parsedDraft.items.map((item) => {
              if (item.category === "labour" && hourlyRate != null) {
                const qty = Number(item.estimatedQuantity) || 1;
                return {
                  ...item,
                  unitPrice: hourlyRate,
                  lineTotal: Number((qty * hourlyRate).toFixed(2)),
                };
              }
              return {
                ...item,
                unitPrice: null,
                lineTotal: null,
              };
            });
            draft = parsedDraft;
          }
        }
      }
    } catch {
      // Fallback below
    }
  }

  const finalDraft = draft ?? buildFallbackDraft(jobDescription, trade, hourlyRate);

  void recordFunnelEvent({
    eventName: "public_ai_estimate_generated",
    sourcePath: "/free-ai-estimate-generator",
    metadata: { trade },
  });

  return NextResponse.json({
    ok: true,
    draft: finalDraft,
    remaining: quota.remaining,
  });
}
