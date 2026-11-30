import type { Metadata } from "next";
import { ComparisonLandingTemplate } from "@/components/marketing/comparison-landing";

export const metadata: Metadata = {
  title: "Quoventra vs Housecall Pro — Simpler AI Estimating & Flat Pricing",
  description:
    "Compare Quoventra vs Housecall Pro for HVAC, plumbing, electrical, and renovation contractors looking for faster AI estimates and transparent flat-rate team plans.",
};

export default function VsHousecallProPage() {
  return (
    <ComparisonLandingTemplate
      badge="Quoventra vs Housecall Pro"
      headline="Faster Estimates Without Enterprise Field-Service Bloat"
      subheadline="Quoventra gives service businesses AI-assisted estimating, client quotation approvals, and invoice management at straightforward flat-rate pricing — including up to 5 team members for $99/month."
      secondaryCtaLabel="Switch from Housecall Pro"
      competitorName="Housecall Pro"
      comparisonTitle="Quoventra vs Housecall Pro"
      comparisonSubtitle="Compare focused AI estimating and invoicing against full-suite home service dispatch software."
      comparisonRows={[
        {
          feature: "Primary strength",
          quoventra: "AI estimate drafting, quotations & invoicing",
          competitor: "Full home-service dispatch & scheduling suite",
        },
        {
          feature: "Entry paid tier",
          quoventra: "Starter at $19/month (30 estimates, email & invoices)",
          competitor: "Verify current entry pricing on Housecall Pro's site",
        },
        {
          feature: "Small-team plan",
          quoventra: "Business at $99/month (up to 5 users, no per-seat fees)",
          competitor: "Verify current multi-user tiers on Housecall Pro's site",
        },
        {
          feature: "AI estimate drafts using your rates",
          quoventra: "Yes — uses your saved catalog & flags missing items",
          competitor: "Verify current AI capabilities",
        },
        {
          feature: "Online client approvals & revisions",
          quoventra: "Included on Professional ($49/mo) & Business ($99/mo)",
          competitor: "Verify current tier availability",
        },
        {
          feature: "Free forever starter tier",
          quoventra: "Yes — 5 estimates/month, PDF export included",
          competitor: "Verify current trial/free availability",
        },
      ]}
      disclaimer="Comparison reviewed November 2026. Competitor features and pricing change frequently; verify current details directly on Housecall Pro's website."
      reasonsTitle="Why Contractors Choose Quoventra Over Heavy Dispatch Suites"
      reasons={[
        {
          title: "Built Around Winning Quotes Faster",
          description:
            "Instead of navigating dozens of dispatch tabs, describe a job and let Quoventra structure labor, materials, and taxes using your saved rates.",
        },
        {
          title: "Start at $0 or $19/Month",
          description:
            "Solo tradespeople get a genuinely usable Starter workflow — 30 estimates, PDF exports, email delivery, and invoice conversion — for $19/month.",
        },
        {
          title: "Team Access Without Seat Anxiety",
          description:
            "Add estimators, office admins, and field leads on the $99/month Business plan with up to 5 users included and zero per-seat surcharges.",
        },
      ]}
      switchOfferHeading="Switching from Housecall Pro?"
      switchOfferBody="Send us your existing quote or price list. We'll help configure your Quoventra workspace and import your customer list cleanly."
      faqs={[
        {
          question: "How does Quoventra handle my saved labor and material pricing?",
          answer:
            "You configure your own hourly rates, fixed services, square-foot rates, and material prices in Quoventra. When you draft an AI estimate, Quoventra pulls directly from your saved catalog.",
        },
        {
          question: "Can my customers approve quotes online?",
          answer:
            "Yes. On Professional ($49/month) and Business ($99/month), every quotation includes a shareable approval link where clients can accept, decline, or request revisions.",
        },
      ]}
    />
  );
}
