-- Phase 16: Built-In VoIP Phone System (Premium Add-on for Professional & Business)
-- Non-destructive migration: adds VoIP add-on columns to subscriptions and creates tenant-isolated VoIP tables.

-- 1. Add VoIP Add-on entitlement columns to subscriptions
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS voip_addon_active BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS voip_stripe_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS voip_monthly_minute_limit INTEGER NOT NULL DEFAULT 500;

-- 2. Provisioned Business Phone Numbers
CREATE TABLE IF NOT EXISTS public.voip_numbers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  friendly_name TEXT NOT NULL DEFAULT 'Main Business Line',
  country TEXT NOT NULL DEFAULT 'CA',
  provider TEXT NOT NULL DEFAULT 'twilio',
  provider_sid TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'released')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voip_numbers_business_id ON public.voip_numbers(business_id);

CREATE TRIGGER voip_numbers_set_updated_at
  BEFORE UPDATE ON public.voip_numbers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Business Call Flows (IVR, Hours, Forwarding, Voicemail, Missed-Call SMS)
CREATE TABLE IF NOT EXISTS public.voip_call_flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL UNIQUE REFERENCES public.businesses(id) ON DELETE CASCADE,
  greeting_text TEXT NOT NULL DEFAULT 'Thank you for calling. Please hold while we connect your call.',
  record_calls BOOLEAN NOT NULL DEFAULT true,
  recording_disclosure TEXT NOT NULL DEFAULT 'This call may be recorded for quality and estimating accuracy.',
  business_hours_enabled BOOLEAN NOT NULL DEFAULT true,
  business_hours_start TEXT NOT NULL DEFAULT '08:00',
  business_hours_end TEXT NOT NULL DEFAULT '18:00',
  ring_strategy TEXT NOT NULL DEFAULT 'browser_first'
    CHECK (ring_strategy IN ('browser_first', 'simultaneous', 'forward_mobile')),
  forward_to_number TEXT,
  voicemail_enabled BOOLEAN NOT NULL DEFAULT true,
  voicemail_greeting TEXT NOT NULL DEFAULT 'We are currently assisting another customer. Please leave your name, number, and project details after the tone.',
  missed_call_sms_enabled BOOLEAN NOT NULL DEFAULT true,
  missed_call_sms_text TEXT NOT NULL DEFAULT 'Sorry we missed your call! Reply with your project details and we will prepare an estimate for you.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER voip_call_flows_set_updated_at
  BEFORE UPDATE ON public.voip_call_flows
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Call Logs (linked to CRM customers + Call-to-AI-Estimate)
CREATE TABLE IF NOT EXISTS public.voip_call_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  direction TEXT NOT NULL DEFAULT 'outbound' CHECK (direction IN ('inbound', 'outbound')),
  from_number TEXT NOT NULL DEFAULT '',
  to_number TEXT NOT NULL,
  contact_name TEXT,
  status TEXT NOT NULL DEFAULT 'completed'
    CHECK (status IN ('initiated', 'ringing', 'in_progress', 'completed', 'missed', 'voicemail', 'failed')),
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  transcript TEXT,
  recording_url TEXT,
  provider_call_sid TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voip_call_logs_business_created
  ON public.voip_call_logs(business_id, created_at DESC);

-- 5. Enable RLS & Grants
ALTER TABLE public.voip_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voip_call_flows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voip_call_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.voip_numbers TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.voip_call_flows TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.voip_call_logs TO authenticated;

CREATE POLICY "voip_numbers_member_all" ON public.voip_numbers
  FOR ALL TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "voip_call_flows_member_all" ON public.voip_call_flows
  FOR ALL TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "voip_call_logs_member_all" ON public.voip_call_logs
  FOR ALL TO authenticated
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));
