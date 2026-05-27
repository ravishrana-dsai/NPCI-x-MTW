"use client";

import { motion } from "framer-motion";
import { CheckCircle2, RefreshCw, ShieldCheck, ShieldX } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { COPY, RUPEES_SAVED_FALLBACK } from "@/lib/constants";
import { formatINR } from "@/lib/utils";
import type { AnalyzeResponse, CallResult } from "@/lib/types";

interface BlockedScreenProps {
  outcome: "BLOCKED" | "PROCEED";
  verdict: AnalyzeResponse;
  amount: number;
  result?: CallResult;
  onReset: () => void;
}

export function BlockedScreen({
  outcome,
  verdict,
  amount,
  result,
  onReset,
}: BlockedScreenProps) {
  const blocked = outcome === "BLOCKED";

  return (
    <Card className="overflow-hidden">
      <div
        className="px-6 sm:px-8 pt-10 pb-8 text-center"
        style={{
          background: blocked
            ? "radial-gradient(120% 80% at 50% 0%, rgba(239,68,68,0.18), transparent 60%)"
            : "radial-gradient(120% 80% at 50% 0%, rgba(16,185,129,0.16), transparent 60%)",
        }}
      >
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 18 }}
          className={`mx-auto h-20 w-20 rounded-full flex items-center justify-center ${
            blocked
              ? "bg-[var(--risk-high)] text-white"
              : "bg-[var(--risk-safe)] text-white"
          }`}
        >
          {blocked ? (
            <ShieldX className="h-10 w-10" />
          ) : (
            <ShieldCheck className="h-10 w-10" />
          )}
        </motion.div>

        <motion.h2
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mt-5 text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900"
        >
          {blocked ? COPY.blocked.title : COPY.proceed.title}
        </motion.h2>
        <motion.p
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.18 }}
          className="mt-2 text-sm text-zinc-600 max-w-md mx-auto"
        >
          {blocked ? COPY.blocked.sub : COPY.proceed.sub}
        </motion.p>

        {blocked ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.28 }}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm border border-zinc-100"
          >
            <CheckCircle2 className="h-4 w-4 text-[var(--risk-safe)]" />
            <span className="text-sm text-zinc-700">
              You saved{" "}
              <span className="font-semibold text-zinc-900">
                {formatINR(amount || RUPEES_SAVED_FALLBACK)}
              </span>
            </span>
          </motion.div>
        ) : null}
      </div>

      <div className="border-t border-zinc-100 px-6 sm:px-8 py-5">
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-3">
          Summary
        </h3>
        <dl className="space-y-2 text-sm">
          <Row label="Payee">
            <span className="text-zinc-900">{verdict.vpaMeta.displayName}</span>
            <span className="ml-2 font-mono text-xs text-zinc-500">
              {verdict.vpaMeta.vpa}
            </span>
          </Row>
          <Row label="Amount">{formatINR(amount)}</Row>
          <Row label="Risk score">
            <Badge
              variant={
                verdict.riskLevel === "HIGH_RISK"
                  ? "high"
                  : verdict.riskLevel === "CAUTION"
                    ? "caution"
                    : "safe"
              }
            >
              {verdict.riskScore} / 100
            </Badge>
          </Row>
          {result ? (
            <Row label="Verification call">
              {humanizeReason(result.endedReason)} ·{" "}
              {result.durationSeconds}s
            </Row>
          ) : null}
        </dl>
      </div>

      <div className="border-t border-zinc-100 bg-zinc-50/70 px-6 sm:px-8 py-5 flex justify-end">
        <Button variant="default" onClick={onReset}>
          <RefreshCw className="h-4 w-4" />
          {blocked ? COPY.blocked.cta : COPY.proceed.cta}
        </Button>
      </div>
    </Card>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs uppercase tracking-wider text-zinc-500">
        {label}
      </dt>
      <dd className="text-right text-zinc-800">{children}</dd>
    </div>
  );
}

function humanizeReason(reason: CallResult["endedReason"]) {
  switch (reason) {
    case "customer-hangup":
      return "Payee hung up";
    case "no-answer":
    case "customer-did-not-answer":
      return "Payee did not answer";
    case "silence-timeout":
      return "Payee stayed silent";
    case "assistant-ended-call":
      return "Payee responded";
    case "exceeded-max-duration":
      return "Call timed out";
    default:
      return "Call ended";
  }
}
