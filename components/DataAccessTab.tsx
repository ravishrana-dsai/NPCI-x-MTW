"use client";

import {
  Activity,
  Database,
  EyeOff,
  FileText,
  Fingerprint,
  Lock,
  MessageSquareWarning,
  PhoneCall,
  Server,
  ShieldCheck,
} from "lucide-react";

interface Signal {
  name: string;
  icon: typeof Database;
  description: string;
  npciSource: string;
  latency: string;
  privacy: "raw" | "aggregated" | "ephemeral" | "consent";
  notes: string;
}

const SIGNALS: Signal[] = [
  {
    name: "VPA registration age",
    icon: Fingerprint,
    description:
      "How long the payee VPA has been active on the UPI network. New VPAs (<30 days) carry materially higher scam priors.",
    npciSource: "NPCI Central Mapper",
    latency: "Real-time (cache hit < 50 ms)",
    privacy: "aggregated",
    notes:
      "Already queried for every UPI transaction during VPA resolution. Nazar adds a `firstSeenAt` timestamp to the existing response.",
  },
  {
    name: "Sender velocity (7-day)",
    icon: Activity,
    description:
      "Count of distinct payers who pushed to this VPA in the last 7 days. A 4-day-old VPA receiving from 89 unique senders is a textbook scam signature.",
    npciSource: "NPCI UPI Switch transaction logs",
    latency: "Near-real-time (5–10 min lag)",
    privacy: "aggregated",
    notes:
      "Already collected for settlement, dispute, and capacity-planning purposes. Nazar reads aggregated counts only — no individual payer identities.",
  },
  {
    name: "Amount velocity (7-day)",
    icon: Activity,
    description:
      "Total ₹ received and median ticket size for the payee in the last 7 days. Unusual spikes relative to VPA age flag mule accounts.",
    npciSource: "NPCI UPI Switch transaction logs",
    latency: "Near-real-time",
    privacy: "aggregated",
    notes:
      "Same pipeline as sender velocity. Numerical aggregates only; never per-transaction.",
  },
  {
    name: "Handle pattern",
    icon: FileText,
    description:
      "Lexical signals in the VPA itself — keywords like 'support', 'kyc', 'officer', 'refund', 'helpdesk' — that impersonate authority.",
    npciSource: "Computed on the fly",
    latency: "Real-time (<1 ms)",
    privacy: "ephemeral",
    notes:
      "Stateless rule + LLM classifier. No data leaves the request lifecycle.",
  },
  {
    name: "Prior scam reports",
    icon: ShieldCheck,
    description:
      "Whether this VPA appears in formal fraud reports — RBI Sachet, NCRP/CFCFRMS, or in chargeback dispute history above a threshold.",
    npciSource:
      "NPCI Chargeback Disputes DB + RBI Sachet + I4C CFCFRMS feed",
    latency: "Daily batch (eventual real-time)",
    privacy: "aggregated",
    notes:
      "Already federated for dispute resolution. Nazar consumes a 'reportedScamCount' integer; never the underlying complaint text.",
  },
  {
    name: "Coercion language",
    icon: MessageSquareWarning,
    description:
      "Phrases in the message the payer is forwarding ('KYC will expire', 'arrest warrant', 'share OTP'). Indicates social-engineering pressure.",
    npciSource: "Payer-supplied text — never persisted",
    latency: "Real-time (<800 ms via on-device or Gemini)",
    privacy: "ephemeral",
    notes:
      "Optional payer-pasted text only. Runs through Gemini or on-device LLM, used for the verdict, then dropped at end of request.",
  },
  {
    name: "Voice verification result",
    icon: PhoneCall,
    description:
      "Whether the payee answered, stated a plausible name and reason, or hung up / went silent when called.",
    npciSource: "Vapi outbound call (PSP-initiated)",
    latency: "20–40 seconds for the call itself",
    privacy: "consent",
    notes:
      "Payee number sourced from the payer (with payer consent). Transcript retained only for the duration of the verdict UI; deleted post-decision.",
  },
  {
    name: "Payee mobile number resolution",
    icon: Database,
    description:
      "Mapping the payee VPA to a callable phone number for the verification step. Only triggered for High-Risk verdicts.",
    npciSource:
      "Payee PSP via NPCI mobile-number lookup (rate-limited, audited)",
    latency: "Real-time (sub-second)",
    privacy: "consent",
    notes:
      "Already exposed in limited form for 'verify recipient name' flows. Nazar uses it under explicit payer consent and only for high-risk cases.",
  },
];

const ARCHITECTURE_NOTES = [
  {
    icon: Server,
    title: "Sidecar deployment",
    body: "Nazar runs as a stateless service alongside the PSP. Each call holds data only for the lifetime of one transaction — no payer profile, no payee dossier, no longitudinal store.",
  },
  {
    icon: EyeOff,
    title: "Data minimisation by default",
    body: "Signals are consumed as numeric aggregates wherever possible (counts, ages, booleans). The full transaction log never enters Nazar.",
  },
  {
    icon: Lock,
    title: "On-device options",
    body: "Coercion-phrase classification and risk-score fusion can both run on a 7B-parameter model on-device, removing the need to send the payer's message off the handset.",
  },
];

const PRIVACY_BADGE: Record<
  Signal["privacy"],
  { label: string; tone: string }
> = {
  raw: {
    label: "Raw record",
    tone: "bg-red-50 text-red-700 border-red-100",
  },
  aggregated: {
    label: "Aggregated only",
    tone: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  ephemeral: {
    label: "Ephemeral",
    tone: "bg-blue-50 text-blue-700 border-blue-100",
  },
  consent: {
    label: "Payer-consented",
    tone: "bg-amber-50 text-amber-700 border-amber-100",
  },
};

export function DataAccessTab() {
  return (
    <div className="space-y-12 max-w-5xl mx-auto">
      <section>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand)]/8 px-3 py-1 text-[10px] uppercase tracking-wider text-[var(--brand)] mb-3">
          <Database className="h-3 w-3" />
          Data Access
        </div>
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 leading-tight">
          Every signal Nazar uses already lives inside NPCI&apos;s rails.
        </h2>
        <p className="mt-4 text-base text-zinc-600 max-w-3xl leading-relaxed">
          This page is a transparent inventory of every piece of data Nazar
          touches, where it comes from for an entity operating at the NPCI
          layer, how fresh it needs to be, and how it&apos;s handled
          downstream. Nothing here requires new collection at the payer or
          payee — only read-access to existing aggregates.
        </p>
      </section>

      <section>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-4">
          Signal inventory
        </h3>
        <div className="hidden lg:block rounded-2xl border border-zinc-200 bg-white overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-zinc-50 text-left text-[11px] uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3 font-medium">Signal</th>
                <th className="px-4 py-3 font-medium">NPCI source</th>
                <th className="px-4 py-3 font-medium">Latency</th>
                <th className="px-4 py-3 font-medium">Handling</th>
              </tr>
            </thead>
            <tbody>
              {SIGNALS.map((s) => {
                const Icon = s.icon;
                const badge = PRIVACY_BADGE[s.privacy];
                return (
                  <tr
                    key={s.name}
                    className="border-t border-zinc-100 align-top"
                  >
                    <td className="px-4 py-4 w-[28%]">
                      <div className="flex items-start gap-2.5">
                        <Icon className="h-4 w-4 mt-0.5 text-[var(--brand)] shrink-0" />
                        <div>
                          <p className="font-semibold text-zinc-900">
                            {s.name}
                          </p>
                          <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                            {s.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 w-[24%] text-zinc-700 text-xs leading-relaxed">
                      {s.npciSource}
                    </td>
                    <td className="px-4 py-4 w-[18%] text-zinc-700 text-xs">
                      {s.latency}
                    </td>
                    <td className="px-4 py-4 w-[30%]">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badge.tone}`}
                      >
                        {badge.label}
                      </span>
                      <p className="mt-2 text-xs text-zinc-500 leading-relaxed">
                        {s.notes}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lg:hidden space-y-3">
          {SIGNALS.map((s) => {
            const Icon = s.icon;
            const badge = PRIVACY_BADGE[s.privacy];
            return (
              <div
                key={s.name}
                className="rounded-2xl border border-zinc-200 bg-white p-4"
              >
                <div className="flex items-start gap-2.5">
                  <Icon className="h-4 w-4 mt-1 text-[var(--brand)] shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-zinc-900 text-sm">
                        {s.name}
                      </p>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider whitespace-nowrap ${badge.tone}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-600 leading-relaxed">
                      {s.description}
                    </p>
                    <dl className="mt-3 grid grid-cols-1 gap-1.5 text-xs">
                      <div className="flex gap-2">
                        <dt className="text-zinc-500 w-20 shrink-0">Source</dt>
                        <dd className="text-zinc-700">{s.npciSource}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="text-zinc-500 w-20 shrink-0">Latency</dt>
                        <dd className="text-zinc-700">{s.latency}</dd>
                      </div>
                    </dl>
                    <p className="mt-2 text-xs text-zinc-500 leading-relaxed">
                      {s.notes}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-4">
          Architecture & privacy posture
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {ARCHITECTURE_NOTES.map((note) => {
            const Icon = note.icon;
            return (
              <div
                key={note.title}
                className="rounded-2xl border border-zinc-200 bg-white p-4"
              >
                <div className="h-9 w-9 rounded-xl bg-[var(--brand)]/8 flex items-center justify-center mb-3">
                  <Icon className="h-4 w-4 text-[var(--brand)]" />
                </div>
                <p className="text-sm font-semibold text-zinc-900">
                  {note.title}
                </p>
                <p className="mt-1.5 text-xs text-zinc-600 leading-relaxed">
                  {note.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-4">
          Operating in this demo
        </h3>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-700 leading-relaxed">
            In this prototype, the signals above are stubbed against a local
            JSON dataset (
            <span className="font-mono text-xs text-zinc-600">
              data/vpas.json
            </span>
            ) and a Gemini-powered risk fuser. The voice verification is
            handled by Vapi when API keys are configured, or by an in-memory
            simulator otherwise — both paths produce the same JSON contract
            (ringing → in-progress → ended + transcript + endedReason) so the
            UI is identical in either mode. See the live/demo chip in the
            header to know which is active.
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--brand)]/20 bg-[var(--brand)]/[0.03] p-6">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[var(--brand)] flex items-center justify-center shrink-0">
            <Lock className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900">
              Why this matters for NPCI
            </p>
            <p className="mt-1 text-sm text-zinc-700 leading-relaxed max-w-2xl">
              Every signal listed above is either already inside NPCI&apos;s
              perimeter (Central Mapper, switch logs, dispute system,
              cross-agency CFCFRMS feed) or transient at the edge (payer
              message, payee voice). Nazar is not asking NPCI to collect new
              data — it&apos;s asking to thread existing telemetry through a
              one-second risk verdict and an optional 30-second voice
              verification, with hard deletion at end of transaction.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
