import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { FaqSection } from "@/components/marketing/faq-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { FaqItem } from "@/config/marketing";

export interface ComparisonRow {
  feature: string;
  quoventra: string;
  competitor: string;
}

export interface ReasonCard {
  title: string;
  description: string;
}

export interface ComparisonLandingProps {
  badge: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel: string;
  secondaryCtaHref?: string;
  competitorName: string;
  comparisonTitle: string;
  comparisonSubtitle: string;
  comparisonRows: ComparisonRow[];
  disclaimer: string;
  reasonsTitle: string;
  reasons: ReasonCard[];
  switchOfferHeading: string;
  switchOfferBody: string;
  faqs: FaqItem[];
}

export function ComparisonLandingTemplate(props: ComparisonLandingProps) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: props.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <main className="flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-primary/[0.06] via-background to-background py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <Badge variant="outline" className="border-primary/30 text-primary">
              {props.badge}
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl leading-tight">
              {props.headline}
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              {props.subheadline}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={props.primaryCtaHref ?? "/register"}>
                <Button size="lg" className="gap-2">
                  {props.primaryCtaLabel ?? "Start Free"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href={props.secondaryCtaHref ?? "/migrate"}>
                <Button size="lg" variant="outline">
                  {props.secondaryCtaLabel}
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Free plan available — no credit card required
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Uses your saved pricing rules — never invents rates
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-border/80 bg-card/80 p-3 shadow-xl backdrop-blur">
              <Image
                src="/hero-laptop.png"
                alt="Quoventra AI-powered estimating, quotation, and invoicing interface"
                width={1200}
                height={800}
                className="w-full h-auto rounded-xl"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-Side Comparison */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {props.comparisonTitle}
            </h2>
            <p className="text-muted-foreground">{props.comparisonSubtitle}</p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="py-3.5 px-4 text-left font-semibold">Feature</th>
                  <th className="py-3.5 px-4 text-left font-semibold text-primary">
                    Quoventra
                  </th>
                  <th className="py-3.5 px-4 text-left font-semibold text-muted-foreground">
                    {props.competitorName}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {props.comparisonRows.map((row) => (
                  <tr key={row.feature} className="hover:bg-muted/20">
                    <td className="py-3.5 px-4 font-medium">{row.feature}</td>
                    <td className="py-3.5 px-4 font-medium text-foreground bg-primary/[0.03]">
                      {row.quoventra}
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      {row.competitor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            {props.disclaimer}
          </p>
        </div>
      </section>

      {/* Three Reasons to Switch */}
      <section className="py-16 bg-muted/30 border-y border-border/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-center">
            {props.reasonsTitle}
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {props.reasons.map((reason, idx) => (
              <Card key={reason.title}>
                <CardHeader>
                  <Badge variant="secondary" className="w-fit mb-2">
                    0{idx + 1}
                  </Badge>
                  <CardTitle className="text-lg">{reason.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed">
                    {reason.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Switching Offer */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-background to-purple-500/10 p-8 sm:p-10 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Guided Migration Program
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {props.switchOfferHeading}
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              {props.switchOfferBody}
            </p>
            <ul className="grid gap-2.5 sm:grid-cols-2 text-sm">
              {[
                "Free onboarding assistance",
                "Help importing customer information via CSV",
                "Assistance configuring labor & material rates",
                "Help recreating existing quote templates",
                "Two months of Professional free for eligible migrating customers*",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              *Eligibility: Verified active subscribers switching from Jobber,
              Housecall Pro, or Joist who submit a migration request through{" "}
              <Link href="/migrate" className="underline text-primary">
                our migration portal
              </Link>
              . Standard subscription terms apply after the promotional period.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/migrate">
                <Button size="lg" className="gap-2">
                  Make the Switch Today
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/free-ai-estimate-generator">
                <Button size="lg" variant="outline">
                  Try Free AI Estimate Generator
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="ghost">
                  Compare All Plans
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="pb-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-6">
          <h2 className="text-2xl font-bold tracking-tight text-center">
            Frequently Asked Questions
          </h2>
          <FaqSection items={props.faqs} />
        </div>
      </section>
    </main>
  );
}
