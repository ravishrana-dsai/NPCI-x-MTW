"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  MessageSquareWarning,
  PhoneCall,
  ShieldAlert,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RiskGauge } from "@/components/RiskGauge";
import { COPY, RISK_LEVEL_LABEL } from "@/lib/constants";
import { formatINR, relativeDays } from "@/lib/utils";
import { unlockSpeechSynthesis } from "@/lib/audio-unlock";
import type { AnalyzeResponse } from "@/lib/types";

interface RiskVerdictProps {
  verdict: AnalyzeResponse;
  amount: number;
  onVerify: () => void;
  onSkip: () => void;
  onReset: () => void;
}

const LEVEL_STYLE = {
  SAFE: {
    badge: "safe" as const,
    accent: "var(--risk-safe)",
    ring: "rgba(16,185,129,0.18)",
    icon: CheckCircle2,
    copy: COPY.verdict.safe,
  },
  CAUTION: {
    badge: "caution" as const,
    accent: "var(--risk-caution)",
    ring: "rgba(245,158,11,0.20)",
    icon: AlertTriangle,
    copy: COPY.verdict.caution,
  },
  HIGH_RISK: {
    badge: "high" as const,
    accent: "var(--risk-high)",
    ring: "rgba(239,68,68,0.22)",
    icon: ShieldAlert,
    copy: COPY.verdict.highRisk,
  },
} as const;

export function RiskVerdict({
  verdict,
  amount,
  onVerify,
  onSkip,
  onReset,
}: RiskVerdictProps) {
  const style = LEVEL_STYLE[verdict.riskLevel];
  const Icon = style.icon;
  const showCallCTA = verdict.riskLevel !== "SAFE";

  return (
    <Card className="overflow-hidden">
      <div
        className="relative px-6 sm:px-8 pt-6 pb-6"
        style={{
          background: `radial-gradient(140% 100% at 50% 0%, ${style.ring}, transparent 60%)`,
        }}
      >
        <div className="flex justify-center">
          <Badge variant={style.badge}>
            <Icon className="h-3.5 w-3.5" />
            {RISK_LEVEL_LABEL[verdict.riskLevel]}
          </Badge>
        </div>

        <div className="mt-4 flex justify-center">
          <RiskGauge score={verdict.riskScore} size={210} />
        </div>

        <h2 className="mt-4 text-center text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900">
          {style.copy.headline}
        </h2>
        <p className="mt-1.5 text-center text-sm text-zinc-600 max-w-md mx-auto">
          {style.copy.sub}
        </p>

        <div className="mt-4 flex flex-wrap items-baseline justify-center gap-x-3">
          <span className="text-xs uppercase tracking-wider text-zinc-500">
            Payee
          </span>
          <span className="text-base font-medium text-zinc-900">
            {verdict.vpaMeta.displayName}
          </span>
          <span className="font-mono text-xs text-zinc-500">
            {verdict.vpaMeta.vpa}
          </span>
        </div>
      </div>

      <div className="border-t border-zinc-100 px-6 sm:px-8 py-5">
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-3">
          Why Nazar flagged this
        </h3>
        <ul className="space-y-2.5">
          {verdict.reasons.map((reason, idx) => (
            <motion.li
              key={`${reason}-${idx}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.12 }}
              className="flex items-start gap-3"
            >
              <span
                className="mt-1.5 h-1.5 w-1.5 rounded-full"
                style={{ background: style.accent }}
              />
              <span className="text-sm leading-relaxed text-zinc-800">
                {reason}
              </span>
            </motion.li>
          ))}
        </ul>

        {verdict.coercionPhrases && verdict.coercionPhrases.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.45 }}
            className="mt-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-3"
          >
            <MessageSquareWarning className="mt-0.5 h-5 w-5 shrink-0 text-[var(--risk-high)]" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--risk-high)]">
                Coercive language detected
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {verdict.coercionPhrases.map((p) => (
                  <span
                    key={p}
                    className="inline-flex items-center rounded-full bg-white/80 border border-red-200 px-2 py-0.5 text-[11px] font-medium text-red-700"
                  >
                    &ldquo;{p}&rdquo;
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-red-700/80">
                These phrases match well-known UPI scam patterns.
              </p>
            </div>
          </motion.div>
        ) : null}

        <dl className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <Stat label="Amount" value={formatINR(amount)} />
          <Stat label="VPA age" value={relativeDays(verdict.vpaMeta.registeredDays)} />
          <Stat
            label={sendersLabel(verdict.vpaMeta.registeredDays)}
            value={`${verdict.vpaMeta.uniqueSenders7d}`}
          />
          <Stat
            label={receivedLabel(verdict.vpaMeta.registeredDays)}
            value={formatINR(verdict.vpaMeta.totalReceived7d)}
          />
          <Stat
            label="Scam reports"
            value={`${verdict.vpaMeta.reportedScam}`}
          />
          <Stat label="Pattern" value={prettyPattern(verdict.vpaMeta.namePattern)} />
        </dl>
      </div>

      <div className="border-t border-zinc-100 bg-zinc-50/60 px-6 sm:px-8 py-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <p className="text-xs text-zinc-500 max-w-xs">
          {showCallCTA
            ? "Nazar can call the payee to confirm their name and intent before your money moves."
            : "Looks safe. You can proceed in your UPI app."}
        </p>
        <div className="flex gap-2 flex-wrap">
          <Button variant="ghost" onClick={onReset}>
            Cancel
          </Button>
          {showCallCTA ? (
            <>
              <Button variant="outline" onClick={onSkip}>
                Skip & proceed
              </Button>
              <Button
                variant="accent"
                onClick={() => {
                  unlockSpeechSynthesis();
                  onVerify();
                }}
              >
                <PhoneCall className="h-4 w-4" />
                Verify with call
              </Button>
            </>
          ) : (
            <Button variant="success" onClick={onSkip}>
              <CheckCircle2 className="h-4 w-4" />
              Continue payment
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-100 bg-white px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-zinc-500">
        {label}
      </div>
      <div className="text-sm font-medium text-zinc-900 truncate">{value}</div>
    </div>
  );
}

function prettyPattern(pattern: string) {
  return pattern.replace(/_/g, " ");
}

function sendersLabel(registeredDays: number) {
  if (registeredDays >= 7) return "Senders (7d)";
  if (registeredDays <= 1) return "Senders (1d)";
  return `Senders (${registeredDays}d)`;
}

function receivedLabel(registeredDays: number) {
  if (registeredDays >= 7) return "Received (7d)";
  if (registeredDays <= 1) return "Received (1d)";
  return `Received (${registeredDays}d)`;
}
