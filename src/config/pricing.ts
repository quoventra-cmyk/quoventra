import type { SubscriptionTier } from "@/types";

export type BillingInterval = "month" | "year";

export interface PlanEntitlementDefinition {
  tier: SubscriptionTier;
  name: string;
  tagline: string;
  description: string;
  highlighted?: boolean;
  badge?: string;
  ctaLabel: string;
  priceMonthly: number;
  priceAnnual: number;
  priceMonthlyCents: number;
  priceAnnualCents: number;
  annualSavings: number;
  /** Numeric backend cap (500 / 5000 for Unlimited* fair-use tiers). */
  monthlyEstimateLimit: number;
  /** Display label for monthly estimates (e.g. "5", "30", "Unlimited*"). */
  monthlyEstimateLabel: string;
  monthlyAiLimit: number;
  monthlyAiLabel: string;
  customerLimit: number;
  teamMemberLimit: number;
  teamMemberLabel: string;
  allowEmailDelivery: boolean;
  allowInvoiceConversion: boolean;
  invoiceConversionLevel: "none" | "basic" | "advanced";
  allowClientApprovalLinks: boolean;
  allowRevisionRequests: boolean;
  allowPaymentTracking: boolean;
  allowCustomBranding: boolean;
  allowAutomation: boolean;
  showViralBranding: boolean;
  showAds: boolean;
  features: string[];
}

/**
 * Single source of truth for Quoventra subscription pricing, usage limits,
 * and feature entitlements. Shared by frontend pricing cards, dashboard
 * billing UI, backend entitlement checks, and Stripe checkout.
 */
export const PLAN_CATALOG: Record<SubscriptionTier, PlanEntitlementDefinition> = {
  free: {
    tier: "free",
    name: "Free",
    tagline: "Test the platform risk-free",
    description: "For solo operators getting started with structured AI estimates.",
    ctaLabel: "Start Free",
    priceMonthly: 0,
    priceAnnual: 0,
    priceMonthlyCents: 0,
    priceAnnualCents: 0,
    annualSavings: 0,
    monthlyEstimateLimit: 5,
    monthlyEstimateLabel: "5 / month",
    monthlyAiLimit: 5,
    monthlyAiLabel: "5 AI drafts / month",
    customerLimit: 25,
    teamMemberLimit: 1,
    teamMemberLabel: "1 user",
    allowEmailDelivery: false,
    allowInvoiceConversion: false,
    invoiceConversionLevel: "none",
    allowClientApprovalLinks: false,
    allowRevisionRequests: false,
    allowPaymentTracking: false,
    allowCustomBranding: false,
    allowAutomation: false,
    showViralBranding: true,
    showAds: true,
    features: [
      "5 estimates per month",
      "5 AI-generated drafts per month",
      "Basic estimate templates",
      "PDF export & download",
      "Up to 25 customer records",
      "1 user included",
      "Quoventra branding on documents",
    ],
  },
  starter: {
    tier: "starter",
    name: "Starter",
    tagline: "Solo contractors & independent pros",
    description:
      "Complete estimating, PDF export, email delivery, and invoice conversion for solo operators.",
    ctaLabel: "Choose Starter",
    priceMonthly: 19,
    priceAnnual: 190,
    priceMonthlyCents: 1900,
    priceAnnualCents: 19000,
    annualSavings: 38,
    monthlyEstimateLimit: 30,
    monthlyEstimateLabel: "30 / month",
    monthlyAiLimit: 30,
    monthlyAiLabel: "30 AI drafts / month",
    customerLimit: 250,
    teamMemberLimit: 1,
    teamMemberLabel: "1 user",
    allowEmailDelivery: true,
    allowInvoiceConversion: true,
    invoiceConversionLevel: "basic",
    allowClientApprovalLinks: false,
    allowRevisionRequests: false,
    allowPaymentTracking: false,
    allowCustomBranding: false,
    allowAutomation: false,
    showViralBranding: true,
    showAds: false,
    features: [
      "30 estimates per month",
      "30 AI-generated drafts per month",
      "Saved labor & material pricing",
      "Standard invoice generation & conversion",
      "Direct email delivery to clients",
      "PDF export & download",
      "Up to 250 customers (ad-free workspace)",
      "1 user included",
    ],
  },
  professional: {
    tier: "professional",
    name: "Professional",
    tagline: "Growing contractors who want automation",
    description:
      "Unlimited estimates*, 100 AI drafts/month, online client approvals, payment tracking, and automation.",
    highlighted: true,
    badge: "Recommended",
    ctaLabel: "Choose Professional",
    priceMonthly: 49,
    priceAnnual: 490,
    priceMonthlyCents: 4900,
    priceAnnualCents: 49000,
    annualSavings: 98,
    monthlyEstimateLimit: 500,
    monthlyEstimateLabel: "Unlimited*",
    monthlyAiLimit: 100,
    monthlyAiLabel: "100 AI drafts / month",
    customerLimit: 2000,
    teamMemberLimit: 1,
    teamMemberLabel: "1 user",
    allowEmailDelivery: true,
    allowInvoiceConversion: true,
    invoiceConversionLevel: "advanced",
    allowClientApprovalLinks: true,
    allowRevisionRequests: true,
    allowPaymentTracking: true,
    allowCustomBranding: true,
    allowAutomation: true,
    showViralBranding: false,
    showAds: false,
    features: [
      "Unlimited estimates* (fair-use policy)",
      "100 AI-generated drafts per month",
      "Client approval links & revision requests",
      "Advanced invoice conversion & payment tracking",
      "Automated email notifications & reminders",
      "Saved pricing catalogs & custom branding",
      "Remove Quoventra document branding",
      "Priority processing",
    ],
  },
  business: {
    tier: "business",
    name: "Business",
    tagline: "Small contracting companies & teams",
    description:
      "Up to 5 team members included with no per-user fees, shared CRM & pricing catalogs, and advanced reporting.",
    badge: "Up to 5 Users Included",
    ctaLabel: "Choose Business",
    priceMonthly: 99,
    priceAnnual: 990,
    priceMonthlyCents: 9900,
    priceAnnualCents: 99000,
    annualSavings: 198,
    monthlyEstimateLimit: 5000,
    monthlyEstimateLabel: "Unlimited*",
    monthlyAiLimit: 300,
    monthlyAiLabel: "300 AI drafts / month",
    customerLimit: 20000,
    teamMemberLimit: 5,
    teamMemberLabel: "Up to 5 users (no per-seat fees)",
    allowEmailDelivery: true,
    allowInvoiceConversion: true,
    invoiceConversionLevel: "advanced",
    allowClientApprovalLinks: true,
    allowRevisionRequests: true,
    allowPaymentTracking: true,
    allowCustomBranding: true,
    allowAutomation: true,
    showViralBranding: false,
    showAds: false,
    features: [
      "Everything in Professional",
      "Up to 5 team members included — no per-user fees",
      "300 AI-generated drafts per month",
      "Team roles, permissions & activity tracking",
      "Shared customer database & pricing catalog",
      "Advanced reporting & analytics",
      "Full custom branding (no Quoventra footer)",
      "Priority support",
    ],
  },
};

export const VOIP_ADDON_CONFIG = {
  id: "voip_phone",
  name: "Quoventra Phone (VoIP Add-on)",
  currency: "CAD",
  priceMonthly: 29,
  priceMonthlyCents: 2900,
  includedMinutesPerMonth: 500,
  eligibleTiers: ["professional", "business"] as SubscriptionTier[],
  highlights: [
    "Dedicated Canadian/US +1 business phone number",
    "Built-in browser softphone dialer & click-to-call",
    "Custom call flows (business hours, forwarding & voicemail)",
    "Missed-call auto-SMS & 500 voice minutes/month included",
    "1-click Call-to-AI-Estimate from call notes & transcripts",
  ],
} as const;

export const ORDERED_PLAN_TIERS: SubscriptionTier[] = [
  "free",
  "starter",
  "professional",
  "business",
];

export const ORDERED_PLANS: PlanEntitlementDefinition[] = ORDERED_PLAN_TIERS.map(
  (t) => PLAN_CATALOG[t]
);

export const COMPARISON_ROWS: Array<{
  feature: string;
  free: string;
  starter: string;
  professional: string;
  business: string;
}> = [
  {
    feature: "Monthly estimates",
    free: "5",
    starter: "30",
    professional: "Unlimited*",
    business: "Unlimited*",
  },
  {
    feature: "AI drafts / month",
    free: "5",
    starter: "30",
    professional: "100",
    business: "300",
  },
  {
    feature: "PDF export",
    free: "Yes",
    starter: "Yes",
    professional: "Yes",
    business: "Yes",
  },
  {
    feature: "Email delivery",
    free: "No",
    starter: "Yes",
    professional: "Yes",
    business: "Yes",
  },
  {
    feature: "Invoice conversion",
    free: "No",
    starter: "Basic",
    professional: "Advanced",
    business: "Advanced",
  },
  {
    feature: "Client approval links",
    free: "No",
    starter: "No",
    professional: "Yes",
    business: "Yes",
  },
  {
    feature: "Client revision requests",
    free: "No",
    starter: "No",
    professional: "Yes",
    business: "Yes",
  },
  {
    feature: "Payment tracking",
    free: "No",
    starter: "No",
    professional: "Yes",
    business: "Yes",
  },
  {
    feature: "Email automation & reminders",
    free: "No",
    starter: "No",
    professional: "Yes",
    business: "Yes",
  },
  {
    feature: "Remove Quoventra document footer",
    free: "No",
    starter: "No",
    professional: "Yes",
    business: "Yes",
  },
  {
    feature: "Team members included",
    free: "1",
    starter: "1",
    professional: "1",
    business: "Up to 5 (no per-seat fees)",
  },
];
