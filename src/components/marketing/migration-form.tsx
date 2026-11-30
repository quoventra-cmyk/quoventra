"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const SOFTWARE_OPTIONS = [
  "Jobber",
  "Housecall Pro",
  "Joist",
  "QuickBooks",
  "Excel / Spreadsheets",
  "Other",
] as const;

export function MigrationForm() {
  const [businessName, setBusinessName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [currentSoftware, setCurrentSoftware] = useState<string>("Jobber");
  const [customerCount, setCustomerCount] = useState("1-50");
  const [requirements, setRequirements] = useState("");
  const [sampleFilename, setSampleFilename] = useState<string | undefined>();
  const [samplePreview, setSamplePreview] = useState<string | undefined>();
  const [requestedSwitchOffer, setRequestedSwitchOffer] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSampleFilename(file.name);
    if (file.type.startsWith("text/") || file.name.endsWith(".csv")) {
      const text = await file.text();
      setSamplePreview(text.slice(0, 4000));
    } else {
      setSamplePreview(`Uploaded attachment: ${file.name} (${Math.round(file.size / 1024)} KB)`);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          contactEmail,
          currentSoftware,
          customerCount,
          requirements,
          sampleFilename,
          sampleContentPreview: samplePreview,
          requestedSwitchOffer,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Unable to submit migration request.");
        return;
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-5 w-5" />
          <span>Migration Request Submitted</span>
        </div>
        <p className="text-sm text-muted-foreground">
          Thanks, <span className="font-medium text-foreground">{businessName}</span>!
          We&apos;ve sent a confirmation to <span className="font-medium text-foreground">{contactEmail}</span>{" "}
          and our onboarding team will follow up with next steps.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/register">
            <Button>Create Your Free Account Now</Button>
          </Link>
          <Link href="/pricing">
            <Button variant="outline">View Plans</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="mig-biz">Business name *</Label>
          <Input
            id="mig-biz"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Apex Plumbing & Heating"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mig-email">Contact email *</Label>
          <Input
            id="mig-email"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="owner@apexplumbing.com"
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="mig-soft">Current software *</Label>
          <select
            id="mig-soft"
            value={currentSoftware}
            onChange={(e) => setCurrentSoftware(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {SOFTWARE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mig-count">Approximate number of customers</Label>
          <select
            id="mig-count"
            value={customerCount}
            onChange={(e) => setCustomerCount(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="1-50">1 – 50 customers</option>
            <option value="51-250">51 – 250 customers</option>
            <option value="251-1000">251 – 1,000 customers</option>
            <option value="1000+">1,000+ customers</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mig-req">Migration requirements</Label>
        <Textarea
          id="mig-req"
          rows={4}
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          placeholder="Tell us what you'd like to bring over: customer list, labor rates, material catalog, or quote templates..."
        />
      </div>

      <div className="space-y-1.5">
        <Label>Optional sample quote or price list (CSV, PDF, TXT)</Label>
        <label className="flex items-center gap-3 rounded-lg border border-dashed border-border px-4 py-3 text-sm cursor-pointer hover:border-primary/50">
          <Upload className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">
            {sampleFilename ?? "Attach a sample quote or CSV price list (optional)"}
          </span>
          <input
            type="file"
            accept=".csv,.txt,.pdf,.png,.jpg,.jpeg"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
        <input
          type="checkbox"
          checked={requestedSwitchOffer}
          onChange={(e) => setRequestedSwitchOffer(e.target.checked)}
          className="mt-0.5 rounded border-border"
        />
        <span>
          Apply for the switching offer: two months of Professional free for
          verified active customers migrating from Jobber, Housecall Pro, or
          Joist.
        </span>
      </label>

      <Button type="submit" className="w-full" size="lg" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Submitting request...
          </>
        ) : (
          "Request Guided Workspace Setup"
        )}
      </Button>
    </form>
  );
}
