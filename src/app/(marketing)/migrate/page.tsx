import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, FileSpreadsheet } from "lucide-react";
import { MigrationForm } from "@/components/marketing/migration-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Switch to Quoventra — Guided Migration & Onboarding",
  description:
    "Switching from Jobber, Housecall Pro, Joist, or spreadsheets? Send us your existing quote or price list and we will help configure your Quoventra workspace.",
};

export default function MigratePage() {
  return (
    <main className="flex-1 py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <Badge variant="outline">Concierge Migration &amp; Onboarding</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Make the Switch to Quoventra Without Starting Over
          </h1>
          <p className="text-lg text-muted-foreground">
            Send us your existing quote or price list. We&apos;ll help configure
            your Quoventra workspace.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle>Request Migration Assistance</CardTitle>
              </CardHeader>
              <CardContent>
                <MigrationForm />
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  What&apos;s Included in Guided Switching
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                {[
                  "Help importing your customer list safely with duplicate protection",
                  "Assistance configuring your labor rates, material catalog & tax rules",
                  "Help recreating your existing quote & invoice layout",
                  "Two months of Professional free for verified active customers migrating from Jobber, Housecall Pro, or Joist",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  Prefer Self-Serve Import?
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-3">
                <p>
                  Already have a CSV export of your customers or price list?
                  Create your account and upload directly with our built-in CSV
                  Importer.
                </p>
                <Link
                  href="/dashboard/import"
                  className="inline-block text-primary font-medium hover:underline"
                >
                  Open CSV Importer →
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
