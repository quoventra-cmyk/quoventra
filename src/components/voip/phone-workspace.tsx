"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Delete,
  GitBranch,
  History,
  Loader2,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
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
import { VOIP_ADDON_CONFIG } from "@/config/pricing";
import { logVoipCallAction, saveCallFlowAction } from "@/services/voip/actions";
import type { BusinessEntitlements } from "@/services/subscriptions/entitlements";

export interface VoipCallFlowRecord {
  greeting_text: string;
  record_calls: boolean;
  recording_disclosure: string;
  business_hours_enabled: boolean;
  business_hours_start: string;
  business_hours_end: string;
  ring_strategy: "browser_first" | "simultaneous" | "forward_mobile";
  forward_to_number: string | null;
  voicemail_enabled: boolean;
  voicemail_greeting: string;
  missed_call_sms_enabled: boolean;
  missed_call_sms_text: string;
}

export interface VoipCallLogRecord {
  id: string;
  direction: "inbound" | "outbound";
  from_number: string;
  to_number: string;
  contact_name: string | null;
  status: string;
  duration_seconds: number;
  notes: string | null;
  transcript: string | null;
  created_at: string;
}

export interface VoipCustomerOption {
  id: string;
  full_name: string;
  phone: string | null;
}

const KEYPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

export function PhoneWorkspace({
  entitlements,
  twilioConfigured,
  initialFlow,
  initialLogs,
  customers,
  checkoutStatus,
}: {
  entitlements: BusinessEntitlements;
  twilioConfigured: boolean;
  initialFlow: VoipCallFlowRecord;
  initialLogs: VoipCallLogRecord[];
  customers: VoipCustomerOption[];
  checkoutStatus?: string;
}) {
  const [tab, setTab] = useState<"dialer" | "flows" | "history">("dialer");
  const [upgrading, setUpgrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Dialer state
  const [dialNumber, setDialNumber] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [contactName, setContactName] = useState("");
  const [callNotes, setCallNotes] = useState("");
  const [calling, setCalling] = useState(false);

  // Call flow state
  const [flow, setFlow] = useState<VoipCallFlowRecord>(initialFlow);
  const [savingFlow, setSavingFlow] = useState(false);

  async function handleAddonCheckout() {
    setError(null);
    setUpgrading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addon: "voip" }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setError(json.error ?? "Unable to start VoIP Add-on Checkout.");
        return;
      }
      window.location.href = json.url;
    } finally {
      setUpgrading(false);
    }
  }

  function handleSelectCustomer(id: string) {
    setSelectedCustomerId(id);
    const match = customers.find((c) => c.id === id);
    if (match) {
      setContactName(match.full_name);
      if (match.phone) setDialNumber(match.phone);
    }
  }

  async function handlePlaceOrLogCall(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    if (!dialNumber.trim()) {
      setError("Enter a phone number or select a customer first.");
      return;
    }

    setCalling(true);
    try {
      // Request token if Twilio is connected
      if (twilioConfigured) {
        const tokRes = await fetch("/api/voip/token", { method: "POST" });
        const tokJson = (await tokRes.json()) as { error?: string };
        if (!tokRes.ok && tokJson.error) {
          setError(tokJson.error);
          return;
        }
      }

      const res = await logVoipCallAction({
        customerId: selectedCustomerId || null,
        contactName: contactName || undefined,
        toNumber: dialNumber.trim(),
        direction: "outbound",
        durationSeconds: 0,
        status: twilioConfigured ? "initiated" : "completed",
        notes: callNotes.trim() || undefined,
      });

      if (!res.ok) {
        setError(res.error ?? "Could not log call.");
        return;
      }

      setSavedMsg(
        twilioConfigured
          ? `Call initiated to ${dialNumber.trim()} and logged.`
          : `Call & notes logged for ${dialNumber.trim()}. Connect Twilio credentials in Vercel to place live PSTN calls.`
      );
      setCallNotes("");
    } finally {
      setCalling(false);
    }
  }

  async function handleSaveFlow(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSavingFlow(true);
    try {
      const res = await saveCallFlowAction({
        greetingText: flow.greeting_text,
        recordCalls: flow.record_calls,
        recordingDisclosure: flow.recording_disclosure,
        businessHoursEnabled: flow.business_hours_enabled,
        businessHoursStart: flow.business_hours_start,
        businessHoursEnd: flow.business_hours_end,
        ringStrategy: flow.ring_strategy,
        forwardToNumber: flow.forward_to_number ?? "",
        voicemailEnabled: flow.voicemail_enabled,
        voicemailGreeting: flow.voicemail_greeting,
        missedCallSmsEnabled: flow.missed_call_sms_enabled,
        missedCallSmsText: flow.missed_call_sms_text,
      });
      if (!res.ok) {
        setError(res.error ?? "Could not save call flow.");
        return;
      }
      setSavedMsg("Call flow routing & voicemail rules saved.");
    } finally {
      setSavingFlow(false);
    }
  }

  // Premium Paywall for non-VoIP workspaces
  if (!entitlements.allowVoip) {
    return (
      <Card className="border-primary/30">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="gap-1">
              <PhoneCall className="h-3 w-3" />
              Premium Add-On
            </Badge>
            <Badge variant="outline">
              +CA${VOIP_ADDON_CONFIG.priceMonthly}/month CAD
            </Badge>
          </div>
          <CardTitle className="text-2xl">
            Built-In VoIP Phone System (Dialer &amp; Call Flows)
          </CardTitle>
          <CardDescription className="text-sm max-w-2xl">
            Make and receive calls right inside Quoventra with a dedicated
            Canadian/US business number, automated call flows, voicemail,
            missed-call auto-SMS, and 1-click Call-to-AI-Estimate. Available as
            a paid add-on for <strong>Professional (CA$49/mo)</strong> and{" "}
            <strong>Business (CA$99/mo)</strong> plans.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <ul className="grid gap-2.5 sm:grid-cols-2 text-sm">
            {VOIP_ADDON_CONFIG.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {error ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            {entitlements.voipEligible ? (
              <Button
                type="button"
                size="lg"
                onClick={handleAddonCheckout}
                disabled={upgrading}
              >
                {upgrading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <PhoneCall className="h-4 w-4" />
                )}
                Enable VoIP Add-On (+CA${VOIP_ADDON_CONFIG.priceMonthly}/mo CAD)
              </Button>
            ) : (
              <Link href="/dashboard/subscription">
                <Button size="lg">
                  Upgrade to Professional or Business First →
                </Button>
              </Link>
            )}
            <Link href="/dashboard/subscription">
              <Button size="lg" variant="outline">
                View Subscription &amp; Billing
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {checkoutStatus === "success" ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          Quoventra Phone (VoIP Add-on) is active! Configure your call flow below.
        </div>
      ) : null}

      {!twilioConfigured ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Twilio Telephony Not Connected Yet (Preview &amp; Call Logging Ready)
            </p>
            <p className="text-xs mt-1 leading-relaxed">
              You can configure all Call Flows, log customer calls, and convert
              call notes into AI Estimates right now. To place live PSTN calls
              with a Canadian/US +1 number, create a free/paid Twilio account and
              add <code className="font-mono">TWILIO_ACCOUNT_SID</code>,{" "}
              <code className="font-mono">TWILIO_AUTH_TOKEN</code>,{" "}
              <code className="font-mono">TWILIO_API_KEY</code>,{" "}
              <code className="font-mono">TWILIO_API_SECRET</code>, and{" "}
              <code className="font-mono">TWILIO_TWIML_APP_SID</code> to Vercel.
            </p>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {savedMsg ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
          {savedMsg}
        </div>
      ) : null}

      {/* Usage & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
          <button
            type="button"
            onClick={() => setTab("dialer")}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium flex items-center gap-1.5 ${
              tab === "dialer"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Phone className="h-4 w-4" />
            Dialer
          </button>
          <button
            type="button"
            onClick={() => setTab("flows")}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium flex items-center gap-1.5 ${
              tab === "flows"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <GitBranch className="h-4 w-4" />
            Call Flows
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium flex items-center gap-1.5 ${
              tab === "history"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <History className="h-4 w-4" />
            Call History ({initialLogs.length})
          </button>
        </div>

        <Badge variant="outline" className="gap-1.5 py-1 px-3">
          <Clock className="h-3.5 w-3.5 text-primary" />
          {entitlements.voipMinutesUsedThisMonth} /{" "}
          {entitlements.voipMinuteLimit} voice min used this month
        </Badge>
      </div>

      {/* TAB 1: DIALER */}
      {tab === "dialer" ? (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Softphone Keypad</CardTitle>
              <CardDescription>
                Dial any Canadian/US number or pick a CRM customer.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={dialNumber}
                  onChange={(e) => setDialNumber(e.target.value)}
                  placeholder="+1 (416) 555-0199"
                  className="text-center font-mono text-base"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setDialNumber((n) => n.slice(0, -1))}
                  aria-label="Backspace"
                >
                  <Delete className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {KEYPAD.map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => setDialNumber((n) => n + digit)}
                    className="rounded-lg border border-border bg-card py-3 text-base font-semibold hover:bg-muted/60 transition"
                  >
                    {digit}
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-muted-foreground flex items-start gap-1.5 pt-1">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  Browser VoIP is not a replacement for 911 emergency calling.
                </span>
              </p>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="text-base">
                Customer Quick-Dial &amp; Call Notes
              </CardTitle>
              <CardDescription>
                Capture job details during the call, then convert them into an
                AI Estimate in one click.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePlaceOrLogCall} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Select CRM Customer</Label>
                    <select
                      value={selectedCustomerId}
                      onChange={(e) => handleSelectCustomer(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="">— Manual / New Caller —</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.full_name} {c.phone ? `(${c.phone})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Contact Name</Label>
                    <Input
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Caller name"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Call Notes / Job Scope Discussed</Label>
                  <Textarea
                    rows={5}
                    value={callNotes}
                    onChange={(e) => setCallNotes(e.target.value)}
                    placeholder="Example: Homeowner wants to replace 200A panel + add 2 EV charger circuits in detached garage. Requested quote by Friday."
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={calling} className="gap-2">
                    {calling ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <PhoneCall className="h-4 w-4" />
                    )}
                    {twilioConfigured ? "Call Now & Log" : "Log Call & Notes"}
                  </Button>

                  {callNotes.trim().length >= 10 ? (
                    <Link
                      href={`/dashboard/ai-estimate?prompt=${encodeURIComponent(callNotes.trim())}`}
                    >
                      <Button type="button" variant="outline" className="gap-2">
                        <Sparkles className="h-4 w-4 text-primary" />
                        Turn Notes into AI Estimate
                      </Button>
                    </Link>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 2: CALL FLOWS */}
      {tab === "flows" ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Inbound Call Flow &amp; Routing Rules
            </CardTitle>
            <CardDescription>
              Control how incoming calls are greeted, routed to your team, sent
              to voicemail, and followed up by SMS.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveFlow} className="space-y-5">
              <div className="space-y-1.5">
                <Label>Welcome Greeting (Text-to-Speech)</Label>
                <Textarea
                  rows={2}
                  value={flow.greeting_text}
                  onChange={(e) =>
                    setFlow({ ...flow, greeting_text: e.target.value })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Ring Strategy</Label>
                  <select
                    value={flow.ring_strategy}
                    onChange={(e) =>
                      setFlow({
                        ...flow,
                        ring_strategy: e.target
                          .value as VoipCallFlowRecord["ring_strategy"],
                      })
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="browser_first">
                      Browser Dialer First, Then Mobile
                    </option>
                    <option value="simultaneous">
                      Ring Browser + Team Simultaneously
                    </option>
                    <option value="forward_mobile">
                      Forward Directly to Mobile
                    </option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Forwarding Phone Number</Label>
                  <Input
                    value={flow.forward_to_number ?? ""}
                    onChange={(e) =>
                      setFlow({ ...flow, forward_to_number: e.target.value })
                    }
                    placeholder="+1 (416) 555-0144"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label>Open</Label>
                    <Input
                      type="time"
                      value={flow.business_hours_start}
                      onChange={(e) =>
                        setFlow({
                          ...flow,
                          business_hours_start: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Close</Label>
                    <Input
                      type="time"
                      value={flow.business_hours_end}
                      onChange={(e) =>
                        setFlow({ ...flow, business_hours_end: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Voicemail Greeting</Label>
                  <Textarea
                    rows={3}
                    value={flow.voicemail_greeting}
                    onChange={(e) =>
                      setFlow({ ...flow, voicemail_greeting: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Missed-Call Auto-SMS Reply</Label>
                  <Textarea
                    rows={3}
                    value={flow.missed_call_sms_text}
                    onChange={(e) =>
                      setFlow({ ...flow, missed_call_sms_text: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flow.record_calls}
                    onChange={(e) =>
                      setFlow({ ...flow, record_calls: e.target.checked })
                    }
                  />
                  <span>Record calls (with Canadian/US disclosure)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flow.voicemail_enabled}
                    onChange={(e) =>
                      setFlow({ ...flow, voicemail_enabled: e.target.checked })
                    }
                  />
                  <span>Enable voicemail &amp; transcription</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flow.missed_call_sms_enabled}
                    onChange={(e) =>
                      setFlow({
                        ...flow,
                        missed_call_sms_enabled: e.target.checked,
                      })
                    }
                  />
                  <span>Send missed-call text-back</span>
                </label>
              </div>

              <Button type="submit" disabled={savingFlow}>
                {savingFlow ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Save Call Flow Settings
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 3: CALL HISTORY */}
      {tab === "history" ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Calls</CardTitle>
            <CardDescription>
              Turn any customer call note or transcript directly into an AI
              Estimate draft.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {initialLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No calls logged yet. Use the Dialer tab to place or log your
                first customer call.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {initialLogs.map((log) => {
                  const aiSeed = log.transcript || log.notes || "";
                  return (
                    <div
                      key={log.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          {log.direction === "inbound" ? (
                            <PhoneIncoming className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <PhoneOutgoing className="h-4 w-4 text-primary" />
                          )}
                          <span>{log.contact_name || log.to_number}</span>
                          <span className="text-xs font-mono text-muted-foreground">
                            {log.to_number}
                          </span>
                          <Badge variant="secondary" className="text-[11px] capitalize">
                            {log.status}
                          </Badge>
                        </div>
                        {aiSeed ? (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {aiSeed}
                          </p>
                        ) : null}
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(log.created_at).toLocaleString()} •{" "}
                          {Math.floor(log.duration_seconds / 60)}m{" "}
                          {log.duration_seconds % 60}s
                        </p>
                      </div>

                      {aiSeed ? (
                        <Link
                          href={`/dashboard/ai-estimate?prompt=${encodeURIComponent(aiSeed)}`}
                        >
                          <Button size="sm" variant="outline" className="gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-primary" />
                            Draft AI Estimate
                          </Button>
                        </Link>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
