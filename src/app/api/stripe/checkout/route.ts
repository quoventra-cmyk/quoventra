import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getPublicEnv } from "@/config/env";
import { PLAN_CATALOG, VOIP_ADDON_CONFIG } from "@/config/pricing";
import { getActiveBusinessContext, getCurrentAuthUser } from "@/lib/auth/session";
import { createInsForgeServerClient } from "@/lib/database/server";
import { getInsForgeAdminClient, getStripeClient } from "@/lib/payments/stripe";
import { getBusinessEntitlements } from "@/services/subscriptions/entitlements";

const bodySchema = z.union([
  z.object({
    addon: z.literal("voip"),
  }),
  z.object({
    tier: z.enum(["starter", "professional", "business"]),
    interval: z.enum(["month", "year"]).default("month"),
  }),
]);

export async function POST(request: NextRequest) {
  const user = await getCurrentAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const context = await getActiveBusinessContext(user.id);
  if (!context || !["owner", "admin"].includes(context.role)) {
    return NextResponse.json(
      { error: "Only business owners or admins can manage billing." },
      { status: 403 }
    );
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json(
      {
        error:
          "Stripe is not configured. Set STRIPE_SECRET_KEY in .env.local to enable subscription checkout.",
      },
      { status: 503 }
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid plan tier or billing interval." },
      { status: 400 }
    );
  }

  const insforge = await createInsForgeServerClient();

  // Reuse or create Stripe Customer
  const { data: existingCustomer } = await insforge.database
    .from("stripe_customers")
    .select("stripe_customer_id")
    .eq("business_id", context.business.id)
    .maybeSingle();

  let stripeCustomerId = existingCustomer?.stripe_customer_id ?? null;
  if (!stripeCustomerId) {
    const created = await stripe.customers.create({
      email: context.business.email ?? user.email,
      name: context.business.name,
      metadata: { business_id: context.business.id },
    });
    stripeCustomerId = created.id;

    const admin = getInsForgeAdminClient();
    if (admin) {
      await admin.database.from("stripe_customers").insert([
        {
          business_id: context.business.id,
          stripe_customer_id: stripeCustomerId,
        },
      ]);
    }
  }

  const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");

  // Handle Premium VoIP Phone Add-on Checkout (+CA$29/mo CAD — Professional & Business only)
  if ("addon" in parsed.data) {
    const entitlements = await getBusinessEntitlements(context.business.id);
    if (!entitlements.voipEligible) {
      return NextResponse.json(
        {
          error:
            "The VoIP Phone System add-on is available exclusively on Professional (CA$49/mo) and Business (CA$99/mo) plans. Please upgrade your plan first.",
        },
        { status: 403 }
      );
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: stripeCustomerId,
      line_items: [
        {
          price_data: {
            currency: "cad",
            unit_amount: VOIP_ADDON_CONFIG.priceMonthlyCents,
            recurring: { interval: "month" },
            product_data: {
              name: `${VOIP_ADDON_CONFIG.name} (${VOIP_ADDON_CONFIG.includedMinutesPerMonth} min/mo)`,
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${appUrl}/dashboard/phone?checkout=success`,
      cancel_url: `${appUrl}/dashboard/subscription?checkout=cancelled`,
      metadata: {
        business_id: context.business.id,
        addon: "voip",
      },
      subscription_data: {
        metadata: {
          business_id: context.business.id,
          addon: "voip",
        },
      },
    });

    return NextResponse.json({ url: session.url });
  }

  const { tier, interval } = parsed.data;
  const catalog = PLAN_CATALOG[tier];

  const { data: plan } = await insforge.database
    .from("subscription_plans")
    .select(
      "id, tier, name, price_monthly_cents, price_annual_cents, stripe_price_id, stripe_annual_price_id"
    )
    .eq("tier", tier)
    .eq("is_active", true)
    .maybeSingle();

  if (!plan) {
    return NextResponse.json({ error: "Plan not found." }, { status: 404 });
  }

  const isAnnual = interval === "year";
  const configuredPriceId = isAnnual
    ? (plan as { stripe_annual_price_id?: string | null }).stripe_annual_price_id
    : plan.stripe_price_id;

  const unitAmount = isAnnual
    ? (plan as { price_annual_cents?: number | null }).price_annual_cents ||
      catalog.priceAnnualCents
    : plan.price_monthly_cents || catalog.priceMonthlyCents;

  // Never charge annual pricing on a monthly interval or vice versa
  const lineItem = configuredPriceId
    ? { price: configuredPriceId, quantity: 1 }
    : {
        price_data: {
          currency: "cad",
          unit_amount: unitAmount,
          recurring: { interval },
          product_data: {
            name: `Quoventra ${plan.name} Plan (${isAnnual ? "Annual — 2 Months Free" : "Monthly"})`,
          },
        },
        quantity: 1,
      };

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: stripeCustomerId,
    line_items: [lineItem],
    success_url: `${appUrl}/dashboard/subscription?checkout=success`,
    cancel_url: `${appUrl}/dashboard/subscription?checkout=cancelled`,
    metadata: {
      business_id: context.business.id,
      tier: plan.tier,
      plan_id: plan.id,
      billing_interval: interval,
    },
    subscription_data: {
      metadata: {
        business_id: context.business.id,
        tier: plan.tier,
        plan_id: plan.id,
        billing_interval: interval,
      },
    },
  });

  return NextResponse.json({ url: session.url });
}
