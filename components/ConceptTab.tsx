"use client";

import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Eye,
  PhoneCall,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

const PROBLEM_STATS = [
  {
    figure: "₹485 cr+",
    label: "Reported UPI fraud losses, FY24",
    note: "Per Ministry of Finance data; actual losses are likely higher.",
  },
  {
    figure: "13.4 lakh",
    label: "Cyber-fraud complaints, 2024",
    note: "Most involve a coerced UPI push payment in the final step.",
  },
  {
    figure: "~9 sec",
    label: "From scam SMS to money gone",
    note: "Today there is no friction between deciding to pay and the payment landing.",
  },
];

const HOW_IT_WORKS = [
  {
    icon: Smartphone,
    title: "User taps Pay",
    body: "Same flow as today — VPA, amount, optional message. Nazar runs the moment the user hits send, before any debit.",
  },
  {
    icon: Brain,
    title: "Risk overlay analyses the payee",
    body: "VPA age, sender velocity, name pattern, prior scam reports, coercive language in the payer's message — fused into a Safe / Caution / High-risk verdict in under a second.",
  },
  {
    icon: PhoneCall,
    title: "If high-risk, Nazar calls the payee",
    body: "Outbound Hinglish voice call in 4–6s asks them to state their name and reason. The payer hears it live.",
  },
  {
    icon: ShieldCheck,
    title: "Verify or block — payer decides",
    body: "If the payee hangs up, stays silent, or refuses — the UPI debit never fires. Money stays in the payer's account.",
  },
];

const WHY_NOW = [
  {
    title: "Bank-side fraud rules miss the social layer",
    body: "Banks see a clean push payment between two valid accounts. They cannot see the WhatsApp message, the urgency, the impersonation — only Nazar (and the user) can.",
  },
  {
    title: "On-device LLMs make this cheap enough",
    body: "Risk reasoning, coercion-phrase detection, and Hinglish voice synthesis all run for fractions of a rupee per check — viable at UPI scale (190M+ daily txns).",
  },
  {
    title: "NPCI already has the telemetry",
    body: "VPA age, sender graphs, dispute history, and prior chargeback patterns already exist in NPCI's pipes. Nazar just needs read-access to wire them into a verdict.",
  },
  {
    title: "A voice call is the right friction",
    body: "Scammers can spoof anything in text — but holding a 30-second live conversation in Hinglish, on a number they don't control, is the bar most scams cannot cross.",
  },
];

const NOT_NAZAR = [
  "Not another KYC re-verification step for the payer",
  "Not a blanket block on first-time payees",
  "Not a chargeback or refund system after the fact",
  "Not a replacement for NPCI's existing fraud rails",
];

export function ConceptTab() {
  return (
    <div className="space-y-12 max-w-4xl mx-auto">
      <section>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand)]/8 px-3 py-1 text-[10px] uppercase tracking-wider text-[var(--brand)] mb-3">
          <Eye className="h-3 w-3" />
          The Concept
        </div>
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 leading-tight">
          A safety layer between intent to pay and money leaving the account.
        </h2>
        <p className="mt-4 text-base text-zinc-600 max-w-2xl leading-relaxed">
          Nazar is an AI-powered overlay that sits on top of every UPI push
          payment. It looks at signals the bank can&apos;t — the message that
          coerced the payer, the age and velocity of the payee&apos;s VPA, the
          payee&apos;s scam-report history — and, for high-risk payments,
          actually phones the payee in real time before letting the debit go
          through.
        </p>
      </section>

      <section>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-4 flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 text-[var(--risk-high)]" />
          The problem
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {PROBLEM_STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-zinc-200 bg-white p-4"
            >
              <p className="text-2xl font-semibold text-zinc-900 tabular-nums">
                {s.figure}
              </p>
              <p className="mt-1 text-sm font-medium text-zinc-700">
                {s.label}
              </p>
              <p className="mt-2 text-xs text-zinc-500 leading-relaxed">
                {s.note}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-zinc-600 leading-relaxed max-w-2xl">
          UPI&apos;s success — instant, irrevocable, frictionless — is also its
          attack surface. Once the user clicks pay, no system between the BHIM
          screen and the NPCI switch is asking the obvious question:{" "}
          <span className="font-medium text-zinc-800">
            does the payer actually know who they&apos;re paying?
          </span>
        </p>
      </section>

      <section>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-4">
          How Nazar works
        </h3>
        <ol className="space-y-3">
          {HOW_IT_WORKS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="rounded-2xl border border-zinc-200 bg-white p-5 flex gap-4"
              >
                <div className="shrink-0">
                  <div className="h-10 w-10 rounded-xl bg-[var(--brand)]/8 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-[var(--brand)]" />
                  </div>
                  <p className="mt-2 text-center text-[10px] font-mono text-zinc-400">
                    0{idx + 1}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-900">
                    {step.title}
                  </p>
                  <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
                    {step.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-4">
          Where Nazar sits in the UPI flow
        </h3>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 overflow-x-auto">
          <FlowDiagram />
        </div>
        <p className="mt-3 text-xs text-zinc-500 leading-relaxed">
          Nazar is a read-only sidecar to the PSP app (BHIM, third-party UPI
          apps, bank apps). It does not touch the NPCI rails or the actual
          debit — it only gates whether the existing debit request is allowed
          to fire.
        </p>
      </section>

      <section>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-4">
          Why this design, why now
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {WHY_NOW.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-zinc-200 bg-white p-4"
            >
              <p className="text-sm font-semibold text-zinc-900">
                {item.title}
              </p>
              <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-4">
          What Nazar is not
        </h3>
        <ul className="grid sm:grid-cols-2 gap-2">
          {NOT_NAZAR.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 text-sm text-zinc-700"
            >
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-400 text-[11px]">
                ×
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-[var(--brand)]/20 bg-[var(--brand)]/[0.03] p-6">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[var(--brand)] flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900">
              The bottom line
            </p>
            <p className="mt-1 text-sm text-zinc-700 leading-relaxed max-w-2xl">
              Today, a scammer&apos;s last hurdle is the user clicking{" "}
              <span className="font-mono">Pay</span>. Nazar adds one more hurdle
              — a 30-second live conversation in Hinglish with a payee who
              cannot be impersonated, on a phone number the scammer does not
              control. That single conversation kills most social-engineering
              UPI scams.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function FlowDiagram() {
  const nodes = [
    { label: "Payer", sub: "BHIM / UPI app" },
    { label: "Nazar overlay", sub: "Risk + voice verify", highlight: true },
    { label: "PSP / Bank", sub: "Debit instruction" },
    { label: "NPCI Switch", sub: "UPI rails" },
    { label: "Payee", sub: "Beneficiary VPA" },
  ];
  return (
    <div className="flex items-stretch gap-2 min-w-[600px]">
      {nodes.map((n, idx) => (
        <div key={n.label} className="flex items-center gap-2 flex-1">
          <div
            className={`flex-1 rounded-xl border px-3 py-3 text-center ${
              n.highlight
                ? "border-[var(--brand)]/40 bg-[var(--brand)]/5"
                : "border-zinc-200 bg-zinc-50/60"
            }`}
          >
            <p
              className={`text-xs font-semibold ${
                n.highlight ? "text-[var(--brand)]" : "text-zinc-800"
              }`}
            >
              {n.label}
            </p>
            <p className="mt-0.5 text-[10px] text-zinc-500 leading-tight">
              {n.sub}
            </p>
          </div>
          {idx < nodes.length - 1 ? (
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          ) : null}
        </div>
      ))}
    </div>
  );
}
