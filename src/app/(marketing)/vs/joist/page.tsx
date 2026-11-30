import type { Metadata } from "next";
import { ComparisonLandingTemplate } from "@/components/marketing/comparison-landing";

export const metadata: Metadata = {
  title: "Quoventra vs Joist — Upgrade to AI-Powered Contractor Estimating",
  description:
    "Compare Quoventra vs Joist for contractors. Move from manual line-item entry to AI-powered estimating, client approval workflows, and flat-rate team pricing.",
};

export default function VsJoistPage() {
  return (
    <ComparisonLandingTemplate
      badge="Quoventra vs Joist"
      headline="Keep the Simplicity of Fast Quoting — Add AI Estimating Power"
      subheadline="Outgrowing manual estimate apps? Quoventra combines clean contractor quoting and invoicing with AI-assisted drafting grounded in your saved business pricing."
      secondaryCtaLabel="Switch from Joist"
      competitorName="Joist"
      comparisonTitle="Quoventra vs Joist"
      comparisonSubtitle="See how Quoventra compares for solo contractors and small teams moving beyond manual quote builders."
      comparisonRows={[
        {
          feature: "AI-powered estimate drafting",
          quoventra: "Yes — structured labor & materials from job descriptions",
          competitor: "Verify current AI features on Joist's site",
        },
        {
          feature: "Saved pricing rules & catalog",
          quoventra: "Multi-method pricing (fixed, hourly, sq ft, material)",
          competitor: "Item list (verify current pricing methods)",
        },
        {
          feature: "Starter pricing",
          quoventra: "$19/month (30 estimates, 30 AI drafts, email & invoices)",
          competitor: "Verify current pricing on Joist's site",
        },
        {
          feature: "Client approval links & revisions",
          quoventra: "Included on Professional ($49/mo) & Business ($99/mo)",
          competitor: "Verify current plan availability",
        },
        {
          feature: "Small-team collaboration",
          quoventra: "Business plan: up to 5 users for $99/month flat",
          competitor: "Verify current multi-user pricing",
        },
        {
          feature: "Branded PDF documents",
          quoventra: "Yes — customizable colors, logo & templates",
          competitor: "Yes",
        },
      ]}
      disclaimer="Comparison reviewed November 2026. Competitor pricing and features may change — verify current offerings directly with Joist."
      reasonsTitle="Three Reasons Contractors Upgrade from Joist to Quoventra"
      reasons={[
        {
          title: "Stop Typing Every Line Item From Scratch",
          description:
            "Describe the job in plain English and Quoventra organizes labor, materials, quantities, and missing-info flags automatically.",
        },
        {
          title: "Complete Quote-to-Invoice Control",
          description:
            "Send professional quotations, capture client approvals and revision requests, convert approved quotes to invoices, and track payments in one workspace.",
        },
        {
          title: "Room to Grow Your Team",
          description:
            "Start solo on Free or $19 Starter, automate on $49 Professional, and scale up to 5 team members on $99 Business with shared customers and catalogs.",
        },
      ]}
      switchOfferHeading="Switching from Joist?"
      switchOfferBody="Send us your existing quote or price list. We'll help configure your Quoventra workspace and migrate your customers smoothly."
      faqs={[
        {
          question: "Is there a free plan to test Quoventra before switching?",
          answer:
            "Yes. Our Free plan includes 5 estimates per month, 5 AI drafts, basic templates, and PDF downloads with no credit card required.",
        },
        {
          question: "Will I lose my existing customer list when switching?",
          answer:
            "No. You can import your customer list and pricing catalog using our CSV Importer with duplicate detection, or request guided onboarding through our migration page.",
        },
      ]}
    />
  );
}
