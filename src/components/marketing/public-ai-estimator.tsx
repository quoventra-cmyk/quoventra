"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Printer,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PublicEstimateDraft } from "@/app/api/public/ai-estimate/route";

const TRADES = [
  "General Contracting",
  "Plumbing",
  "Electrical",
  "HVAC",
  "Roofing",
  "Painting & Drywall",
  "Landscaping & Lawn Care",
  "Cleaning Services",
  "Moving & Logistics",
] as const;

export function PublicAiEstimator() {
  const [trade, setTrade] = useState<string>("General Contracting");
  const [hourlyRate, setHourlyRate] = useState<string>("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [remaining, setRemaining] = useState<number>(2);
  const [draft, setDraft] = useState<PublicEstimateDraft | null>(null);

  async function handleGenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/public/ai-estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trade,
          hourlyRate: hourlyRate.trim() ? Number(hourlyRate) : "",
          jobDescription,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        draft?: PublicEstimateDraft;
        remaining?: number;
        limitReached?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not generate estimate draft.");
        if (json.limitReached) setLimitReached(true);
        if (typeof json.remaining === "number") setRemaining(json.remaining);
        return;
      }
      if (json.draft) setDraft(json.draft);
      if (typeof json.remaining === "number") setRemaining(json.remaining);
    } finally {
      setLoading(false);
    }
  }

  const knownSubtotal = draft
    ? draft.items.reduce((sum, item) => sum + (item.lineTotal ?? 0), 0)
    : 0;

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Describe Your Job
            </CardTitle>
            <Badge variant="secondary">
              {remaining} free sample{remaining === 1 ? "" : "s"} remaining today
            </Badge>
          </div>
          <CardDescription>
            Quoventra structures labor, materials, assumptions, and missing
            information for your review — without inventing fake prices.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pub-trade">Trade / Industry</Label>
                <select
                  id="pub-trade"
                  value={trade}
                  onChange={(e) => setTrade(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {TRADES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pub-rate">
                  Your hourly labor rate (optional, USD)
                </Label>
                <Input
                  id="pub-rate"
                  type="number"
                  min="1"
                  step="1"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  placeholder="e.g. 95 (leave blank to keep unpriced)"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pub-desc">Job description *</Label>
              <Textarea
                id="pub-desc"
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Example: Replace a 50-gallon gas water heater in a residential basement, install new expansion tank, haul away old unit, and test gas and venting lines."
                required
              />
            </div>

            {error ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive space-y-2">
                <p>{error}</p>
                {limitReached ? (
                  <Link href="/register" className="inline-block">
                    <Button size="sm">Create Free Quoventra Account →</Button>
                  </Link>
                ) : null}
              </div>
            ) : null}

            <Button
              type="submit"
              size="lg"
              className="w-full sm:w-auto gap-2"
              disabled={loading || limitReached}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Structuring Estimate...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Sample Estimate
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {draft ? (
        <div className="space-y-6">
          {/* Conversion Banner */}
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
            <div className="space-y-1">
              <p className="font-semibold text-sm flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Your estimate is ready.
              </p>
              <p className="text-xs text-muted-foreground">
                Create your free Quoventra account to save your estimates,
                configure your pricing, and manage your customers.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Preview / Print PDF
              </Button>
              <Link href="/register">
                <Button size="sm" className="gap-1.5">
                  Create Free Account
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Printable Sample Estimate Document */}
          <Card className="overflow-hidden">
            <CardHeader className="bg-muted/30 border-b border-border">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Badge variant="outline" className="mb-2">
                    Sample AI Estimate Draft
                  </Badge>
                  <CardTitle className="text-xl">{draft.projectTitle}</CardTitle>
                  <CardDescription className="mt-1">
                    {draft.scopeSummary}
                  </CardDescription>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground">Quoventra</p>
                  <p>AI-Assisted Draft</p>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-6 space-y-6">
              {/* Line Items */}
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="py-2.5 px-3 text-left font-semibold">
                        Line Item
                      </th>
                      <th className="py-2.5 px-3 text-left font-semibold">
                        Category
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold">
                        Qty
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold">
                        Unit Price
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold">
                        Line Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {draft.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-3 px-3">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.description}
                          </p>
                          <p className="text-[11px] text-primary mt-0.5">
                            {item.pricingNote}
                          </p>
                        </td>
                        <td className="py-3 px-3 capitalize text-xs text-muted-foreground">
                          {item.category}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          {item.estimatedQuantity} {item.unit}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap text-muted-foreground">
                          {item.unitPrice != null
                            ? `$${item.unitPrice.toFixed(2)}`
                            : "Enter your rate"}
                        </td>
                        <td className="py-3 px-3 text-right font-medium whitespace-nowrap">
                          {item.lineTotal != null
                            ? `$${item.lineTotal.toFixed(2)}`
                            : "Pending pricing"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {knownSubtotal > 0 ? (
                <div className="flex justify-end text-sm">
                  <div className="rounded-lg bg-muted/40 px-4 py-2 text-right">
                    <span className="text-muted-foreground mr-4">
                      Priced Labor Subtotal (before materials &amp; tax):
                    </span>
                    <span className="font-bold">
                      ${knownSubtotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              ) : null}

              {/* Assumptions & Missing Info */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 space-y-2">
                  <h3 className="text-sm font-semibold flex items-center gap-2 text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    Missing Information Flagged for Review
                  </h3>
                  <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                    {draft.missingInformation.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-2">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-primary" />
                    Assumptions &amp; Human Review Required
                  </h3>
                  <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                    {draft.assumptions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-muted-foreground pt-1 border-t border-border">
                    {draft.humanReviewNotice}
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground text-center pt-2 border-t border-border">
                Created with Quoventra — AI-powered estimates and invoicing •
                quoventraa.com
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
