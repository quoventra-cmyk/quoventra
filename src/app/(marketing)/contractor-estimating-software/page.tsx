import type { Metadata } from "next";
import { ComparisonLandingTemplate } from "@/components/marketing/comparison-landing";

export const metadata: Metadata = {
  title: "Contractor Estimating Software with AI | Quoventra",
  description:
    "AI-powered contractor estimating software for construction, plumbing, electrical, HVAC, roofing, landscaping, and cleaning businesses. Start free today.",
};

export default function ContractorEstimatingSoftwarePage() {
  return (
    <ComparisonLandingTemplate
      badge="Contractor Estimating Software"
      headline="Contractor Estimating Software Powered by Your Own Pricing Rules"
      subheadline="Stop losing evenings to spreadsheets and handwritten quotes. Quoventra helps contractors draft itemized estimates with AI, send branded quotations for client approval, and convert approved jobs into invoices."
      primaryCtaLabel="Start Free"
      secondaryCtaLabel="Try Free AI Estimator"
      secondaryCtaHref="/free-ai-estimate-generator"
      competitorName="Spreadsheets & Manual Quoting"
      comparisonTitle="Quoventra vs Spreadsheets & Manual Estimating"
      comparisonSubtitle="See why modern trade businesses move from Word/Excel templates to structured AI estimating."
      comparisonRows={[
        {
          feature: "Drafting itemized estimates",
          quoventra: "Describe the job → AI structures labor & materials",
          competitor: "Manual copy-paste and formula maintenance",
        },
        {
          feature: "Pricing consistency",
          quoventra: "Pulls from your saved labor & material catalog",
          competitor: "Easy to misquote or use outdated rates",
        },
        {
          feature: "Missing scope detection",
          quoventra: "Flags missing permits, tax, quantities & assumptions",
          competitor: "Relies on manual memory under time pressure",
        },
        {
          feature: "Client approval & audit trail",
          quoventra: "Shareable approval links with timestamped history",
          competitor: "Scattered email threads and text messages",
        },
        {
          feature: "Invoice conversion",
          quoventra: "One-click conversion from approved quotation",
          competitor: "Re-typing totals into separate invoice files",
        },
      ]}
      disclaimer="Quoventra AI assists with drafting and flags missing information; every estimate stays fully editable and requires human review before sending."
      reasonsTitle="Engineered for Real-World Trade & Service Workflows"
      reasons={[
        {
          title: "Works Across Every Service Trade",
          description:
            "Built for construction, renovation, plumbing, electrical, HVAC, roofing, painting, landscaping, cleaning, and moving businesses.",
        },
        {
          title: "Flexible Pricing Methods",
          description:
            "Configure fixed, hourly, square-foot, distance, per-item, and material rates with jurisdiction-aware tax settings.",
        },
        {
          title: "Professional Branded PDFs",
          description:
            "Export clean estimates, quotations, and invoices with your company logo, colors, terms, and itemized breakdowns.",
        },
      ]}
      switchOfferHeading="Moving Over From Spreadsheets or Another Tool?"
      switchOfferBody="Upload your customer list and price catalog with our built-in CSV importer, or send us your existing quote template for guided setup."
      faqs={[
        {
          question: "Can I try Quoventra's AI estimator without creating an account?",
          answer:
            "Yes! Try our public Free AI Estimate Generator at /free-ai-estimate-generator to test structured estimate drafting before signing up.",
        },
        {
          question: "Which trades can use Quoventra?",
          answer:
            "Quoventra supports 20+ service industries including general contracting, plumbing, electrical, HVAC, roofing, painting, landscaping, cleaning, and logistics.",
        },
      ]}
    />
  );
}
