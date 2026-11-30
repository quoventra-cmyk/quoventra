import type { Metadata } from "next";
import { ComparisonLandingTemplate } from "@/components/marketing/comparison-landing";

export const metadata: Metadata = {
  title: "Quoventra vs Jobber — AI Estimating & Flat-Rate Pricing",
  description:
    "Compare Quoventra vs Jobber for contractors. Get AI-powered estimates, client approval links, invoicing, and up to 5 team members for $99/month with no per-seat fees.",
};

export default function VsJobberPage() {
  return (
    <ComparisonLandingTemplate
      badge="Quoventra vs Jobber"
      headline="Tired of Paying More for Software Than You Actually Use?"
      subheadline="Meet Quoventra — the AI-powered estimating, quotation, and invoicing platform built for contractors who want faster quotes, smarter workflows, and predictable pricing without expensive per-seat fees."
      primaryCtaLabel="Start Free"
      secondaryCtaLabel="Switch from Jobber & Save"
      competitorName="Jobber"
      comparisonTitle="Quoventra vs Jobber: Side-by-Side Comparison"
      comparisonSubtitle="Honest comparison for contractors evaluating AI estimating and flat-rate team billing versus full field-service dispatch suites."
      comparisonRows={[
        {
          feature: "Core focus",
          quoventra: "AI estimating, quotations, and invoicing",
          competitor: "Field service management & dispatch",
        },
        {
          feature: "AI estimate drafting",
          quoventra: "Built-in across all plans (5 to 300 AI drafts/mo)",
          competitor: "Verify current offering on Jobber's site",
        },
        {
          feature: "Pricing structure",
          quoventra: "Flat-rate CAD subscriptions (CA$0, CA$19, CA$49, CA$99/mo)",
          competitor: "Tiered subscriptions and applicable seat limits",
        },
        {
          feature: "Small-team pricing",
          quoventra: "CA$99/month Business plan (up to 5 users included)",
          competitor: "Verify current multi-user pricing on Jobber's site",
        },
        {
          feature: "Client approval links",
          quoventra: "Included on Professional (CA$49/mo) & Business (CA$99/mo)",
          competitor: "Verify current plan availability",
        },
        {
          feature: "PDF estimates & invoices",
          quoventra: "Yes — 100 customizable templates on every tier",
          competitor: "Yes",
        },
        {
          feature: "Invoicing & payment tracking",
          quoventra: "Starter (CA$19/mo) invoicing; Pro (CA$49/mo) payment tracking",
          competitor: "Yes",
        },
        {
          feature: "Scheduling & GPS dispatch",
          quoventra: "Not our primary focus",
          competitor: "Core functionality",
        },
      ]}
      disclaimer="Comparison reviewed November 2026. Competitor features, plans, and pricing may change at any time — always verify current offerings directly with Jobber."
      reasonsTitle="Three Reasons Contractors Switch from Jobber to Quoventra"
      reasons={[
        {
          title: "Predictable Pricing",
          description:
            "Avoid paying for heavy dispatch modules you do not use. Get focused estimating, quotation, and invoicing tools at clear monthly or annual rates.",
        },
        {
          title: "AI-Powered Estimating",
          description:
            "Turn plain-language job descriptions into structured, itemized estimates using your own saved labor rates, materials, and pricing rules — never invented prices.",
        },
        {
          title: "Flat-Rate Team Pricing",
          description:
            "Give your small contracting team access to Business features with up to 5 included team members for $99/month — no per-user fees.",
        },
      ]}
      switchOfferHeading="Switching from Jobber, Housecall Pro, or Joist?"
      switchOfferBody="Send us your existing quote or price list. We'll help configure your Quoventra workspace so your team can move over without losing momentum."
      faqs={[
        {
          question: "Can I import my customers and price list from Jobber?",
          answer:
            "Yes. Export your customers or services as a CSV from Jobber and upload them directly in Quoventra's built-in CSV Importer with column mapping, validation, and duplicate protection.",
        },
        {
          question: "Does Quoventra invent labor or material prices with AI?",
          answer:
            "Never. Quoventra AI drafts structured line items from your job description using your saved business rates and flags any missing pricing or quantities for your review.",
        },
        {
          question: "When should I choose Jobber instead of Quoventra?",
          answer:
            "If your business primarily needs live GPS truck dispatch, route optimization, and complex crew scheduling, Jobber is built for that. If your priority is fast AI estimating, clean quotations, client approvals, and invoicing at predictable flat-rate pricing, Quoventra is built for you.",
        },
      ]}
    />
  );
}
