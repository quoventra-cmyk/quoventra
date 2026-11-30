import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { recordFunnelEvent } from "@/lib/analytics/funnel";
import { sendEmailViaResend } from "@/lib/email/resend";
import { getSupabaseAdminClient } from "@/lib/payments/stripe";

const migrationSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required.").max(160),
  contactEmail: z.string().trim().email("Enter a valid contact email."),
  currentSoftware: z.string().trim().min(2, "Select your current software.").max(80),
  customerCount: z.string().trim().max(40).default(""),
  requirements: z.string().trim().max(2500).default(""),
  sampleFilename: z.string().trim().max(200).optional(),
  sampleContentPreview: z.string().trim().max(6000).optional(),
  requestedSwitchOffer: z.boolean().default(true),
});

export async function POST(request: NextRequest) {
  const parsed = migrationSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid form input." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const admin = getSupabaseAdminClient();
  if (admin) {
    const { error } = await admin.database.from("migration_requests").insert([
      {
        business_name: d.businessName,
        contact_email: d.contactEmail,
        current_software: d.currentSoftware,
        customer_count: d.customerCount,
        requirements: d.requirements,
        sample_filename: d.sampleFilename ?? null,
        sample_content_preview: d.sampleContentPreview ?? null,
        requested_switch_offer: d.requestedSwitchOffer,
      },
    ]);

    if (error) {
      return NextResponse.json(
        { ok: false, error: "Could not save your migration request. Please try again." },
        { status: 500 }
      );
    }
  }

  void recordFunnelEvent({
    eventName: "migration_request_submitted",
    sourcePath: "/migrate",
    metadata: { currentSoftware: d.currentSoftware },
  });

  // Send confirmation email to the customer if Resend is configured
  void sendEmailViaResend({
    to: d.contactEmail,
    subject: "We received your Quoventra migration request",
    text: `Hi ${d.businessName},\n\nThank you for requesting migration assistance from ${d.currentSoftware} to Quoventra.\n\nOur onboarding team will review your workspace requirements and follow up at ${d.contactEmail} with next steps.\n\nIn the meantime, you can create your free account and test our built-in CSV Importer at https://www.quoventraa.com/register.\n\n— The Quoventra Team`,
    html: `<p>Hi <strong>${d.businessName}</strong>,</p><p>Thank you for requesting migration assistance from <strong>${d.currentSoftware}</strong> to Quoventra.</p><p>Our onboarding team will review your requirements and follow up at ${d.contactEmail} with next steps.</p><p>In the meantime, you can start free and try our built-in CSV Importer at <a href="https://www.quoventraa.com/register">quoventraa.com/register</a>.</p><p>— The Quoventra Team</p>`,
  });

  return NextResponse.json({
    ok: true,
    message:
      "Migration request received! Our onboarding team will review your details and follow up by email.",
  });
}
