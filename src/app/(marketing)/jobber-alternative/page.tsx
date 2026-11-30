import type { Metadata } from "next";
import { ComparisonLandingTemplate } from "@/components/marketing/comparison-landing";

export const metadata: Metadata = {
  title: "Best Jobber Alternative for Estimating & Invoicing | Quoventra",
  description:
    "Looking for a simpler, more affordable Jobber alternative? Quoventra delivers AI-powered estimates, client approvals, invoicing, and flat-rate team pricing.",
};

export default function JobberAlternativePage() {
  return (
    <ComparisonLandingTemplate
      badge="Jobber Alternative"
      headline="The Practical Jobber Alternative Built for Fast Estimates & Invoices"
      subheadline="If you want professional estimates, online client approvals, and clean invoicing without paying per-seat fees for dispatch features you rarely touch, Quoventra was designed for your business."
      secondaryCtaLabel="Plan Your Migration"
      competitorName="Traditional FSM Suites (e.g. Jobber)"
      comparisonTitle="Why Service Businesses Pick Quoventra as a Jobber Alternative"
      comparisonSubtitle="Focused estimating and invoicing velocity with transparent subscription tiers."
      comparisonRows={[
        {
          feature: "Monthly starting price",
          quoventra: "CA$0 Free • CA$19 Starter • CA$49 Pro • CA$99 Business (CAD)",
          competitor: "Verify current tiered & per-user pricing",
        },
        {
          feature: "AI estimate drafting",
          quoventra: "Structured drafts grounded in your saved rates",
          competitor: "Varies by platform and tier",
        },
        {
          feature: "5-person team cost",
          quoventra: "CA$99/month flat (or CA$990/year — 2 months free)",
          competitor: "Often scales with additional user seats",
        },
        {
          feature: "Estimate → Quotation → Invoice flow",
          quoventra: "Unified workflow with immutable pricing snapshots",
          competitor: "Available across select tiers",
        },
        {
          feature: "CSV customer & catalog import",
          quoventra: "Built-in with mapping, preview & duplicate checks",
          competitor: "Varies by plan",
        },
      ]}
      disclaimer="Information reviewed November 2026. Always verify current third-party pricing and feature availability directly with each vendor."
      reasonsTitle="Built for Contractors Who Want Less Software Overhead"
      reasons={[
        {
          title: "Honest Numerical Limits",
          description:
            "No vague tiers. Every plan clearly lists monthly estimates, AI drafts, customer capacity, and included seats upfront.",
        },
        {
          title: "Annual Billing Saves 2 Full Months",
          description:
            "Switch to annual billing on Starter ($190/yr), Professional ($490/yr), or Business ($990/yr) and keep 2 months free every year.",
        },
        {
          title: "Guided Onboarding & CSV Import",
          description:
            "Bring over your customer records, labor rates, and material catalogs without re-entering everything manually.",
        },
      ]}
      switchOfferHeading="Ready to Switch from Jobber?"
      switchOfferBody="Send us your existing quote or price list. We'll help configure your Quoventra workspace — and eligible migrating customers receive two months of Professional free."
      faqs={[
        {
          question: "What makes Quoventra different from all-in-one field service apps?",
          answer:
            "Quoventra focuses deeply on the revenue side of your business: turning job notes into accurate AI-assisted estimates, getting quotations approved quickly, and converting them into clean invoices.",
        },
        {
          question: "How many team members are included in the Business plan?",
          answer:
            "Up to 5 team members are included in the $99/month Business plan with no per-user fees.",
        },
      ]}
    />
  );
}
