-- Phase 15: Pricing Optimization, Annual Billing, Customer Migration & Conversion Analytics
-- Non-destructive migration: preserves all existing subscriptions, businesses, and user data.

-- 1. Add annual billing columns to subscription_plans
ALTER TABLE public.subscription_plans
  ADD COLUMN IF NOT EXISTS price_annual_cents INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stripe_annual_price_id TEXT;

-- 2. Add billing_interval to subscriptions (defaults to 'month' for existing subscribers)
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS billing_interval TEXT NOT NULL DEFAULT 'month'
    CHECK (billing_interval IN ('month', 'year'));

-- 3. Update seeded plan limits & annual pricing (2 months free on annual)
UPDATE public.subscription_plans
SET
  price_monthly_cents = 0,
  price_annual_cents = 0,
  monthly_estimate_limit = 5,
  monthly_ai_limit = 5,
  customer_limit = 25,
  team_member_limit = 1,
  allow_custom_branding = false,
  allow_automation = false,
  show_ads = true
WHERE tier = 'free';

UPDATE public.subscription_plans
SET
  price_monthly_cents = 1900,
  price_annual_cents = 19000,
  monthly_estimate_limit = 30,
  monthly_ai_limit = 30,
  customer_limit = 250,
  team_member_limit = 1,
  allow_custom_branding = false,
  allow_automation = false,
  show_ads = false
WHERE tier = 'starter';

UPDATE public.subscription_plans
SET
  price_monthly_cents = 4900,
  price_annual_cents = 49000,
  monthly_estimate_limit = 500,
  monthly_ai_limit = 100,
  customer_limit = 2000,
  team_member_limit = 1,
  allow_custom_branding = true,
  allow_automation = true,
  show_ads = false
WHERE tier = 'professional';

UPDATE public.subscription_plans
SET
  price_monthly_cents = 9900,
  price_annual_cents = 99000,
  monthly_estimate_limit = 5000,
  monthly_ai_limit = 300,
  customer_limit = 20000,
  team_member_limit = 5,
  allow_custom_branding = true,
  allow_automation = true,
  show_ads = false
WHERE tier = 'business';

-- 4. Concierge Migration Requests (Phase 5)
CREATE TABLE IF NOT EXISTS public.migration_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  current_software TEXT NOT NULL,
  customer_count TEXT NOT NULL DEFAULT '',
  requirements TEXT NOT NULL DEFAULT '',
  sample_filename TEXT,
  sample_content_preview TEXT,
  requested_switch_offer BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_progress', 'completed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.migration_requests ENABLE ROW LEVEL SECURITY;

-- Public visitors can submit migration requests; only platform admins can read/manage them
GRANT INSERT ON public.migration_requests TO anon, authenticated;
GRANT SELECT, UPDATE ON public.migration_requests TO authenticated;

CREATE POLICY "migration_requests_insert_public" ON public.migration_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "migration_requests_admin_select" ON public.migration_requests
  FOR SELECT TO authenticated
  USING (public.is_platform_admin());

CREATE POLICY "migration_requests_admin_update" ON public.migration_requests
  FOR UPDATE TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- 5. Privacy-Safe Conversion Funnel Events (Phase 9)
CREATE TABLE IF NOT EXISTS public.funnel_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name TEXT NOT NULL,
  business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  plan_tier TEXT,
  billing_interval TEXT,
  source_path TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_funnel_events_name_created
  ON public.funnel_events(event_name, created_at DESC);

ALTER TABLE public.funnel_events ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.funnel_events TO anon, authenticated;
GRANT SELECT ON public.funnel_events TO authenticated;

CREATE POLICY "funnel_events_insert_public" ON public.funnel_events
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "funnel_events_admin_select" ON public.funnel_events
  FOR SELECT TO authenticated
  USING (public.is_platform_admin());

-- 6. Server-side rate limiting table for Public Free AI Estimate Generator (Phase 6)
CREATE TABLE IF NOT EXISTS public.public_ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash TEXT NOT NULL,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  generation_count INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (ip_hash, usage_date)
);

ALTER TABLE public.public_ai_usage ENABLE ROW LEVEL SECURITY;
-- Accessed exclusively via service_role on the server
