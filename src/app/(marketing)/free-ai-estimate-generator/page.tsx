import type { Metadata } from "next";
import { PublicAiEstimator } from "@/components/marketing/public-ai-estimator";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Free AI Estimate Generator for Contractors | Quoventra",
  description:
    "Try Quoventra's free AI estimate generator. Enter a job description to structure labor, materials, assumptions, and missing-info flags — without invented prices.",
};

export default function FreeAiEstimateGeneratorPage() {
  return (
    <main className="flex-1 py-16 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <Badge variant="outline">Free Contractor Tool</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Free AI Estimate Generator
          </h1>
          <p className="text-lg text-muted-foreground">
            Describe any service or contracting job to generate a structured
            estimate draft with flagged assumptions and missing scope items.
          </p>
        </div>

        <PublicAiEstimator />
      </div>
    </main>
  );
}
