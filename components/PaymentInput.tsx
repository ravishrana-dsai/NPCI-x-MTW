"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  Pencil,
  ScanText,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { listDemoVpas } from "@/lib/vpa-db";
import { COPY, DEMO_AMOUNTS } from "@/lib/constants";
import { formatINR } from "@/lib/utils";
import type { ExtractResponse, VpaRecord } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { WhatsAppExtractor } from "@/components/WhatsAppExtractor";

type Tab = "manual" | "screenshot";

interface PaymentInputProps {
  onSubmit: (input: { vpa: string; amount: number; message?: string }) => void;
  disabled?: boolean;
}

export function PaymentInput({ onSubmit, disabled }: PaymentInputProps) {
  const [tab, setTab] = useState<Tab>("manual");
  const [extractedFrom, setExtractedFrom] = useState<
    null | ExtractResponse["source"]
  >(null);
  const [vpa, setVpa] = useState("customercare.help@upi");
  const [displayName, setDisplayName] = useState("Customer Care Help");
  const [amount, setAmount] = useState<string>("15000");
  const [message, setMessage] = useState("Urgent KYC update required");

  const handleExtracted = (data: {
    vpa: string;
    amount: number;
    message: string;
    source?: ExtractResponse["source"];
  }) => {
    setVpa(data.vpa);
    const handle = data.vpa.split("@")[0] ?? data.vpa;
    const niceName = handle
      .replace(/[._-]+/g, " ")
      .split(" ")
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(" ");
    setDisplayName(niceName || "Payee");
    setAmount(String(data.amount));
    setMessage(data.message);
    setExtractedFrom(data.source ?? "gemini-vision");
    setTab("manual");
  };

  const demoVpas = useMemo<VpaRecord[]>(() => listDemoVpas(), []);
  const numericAmount = Number(amount);
  const canSubmit =
    vpa.trim().length > 3 && Number.isFinite(numericAmount) && numericAmount > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      vpa: vpa.trim(),
      amount: numericAmount,
      message: message.trim() || undefined,
    });
  };

  const handleSelectVpa = (v: VpaRecord) => {
    setVpa(v.vpa);
    setDisplayName(v.displayName);
    if (
      v.namePattern === "corporate_impersonation" ||
      v.namePattern === "government_impersonation" ||
      v.namePattern === "authority_impersonation"
    ) {
      setAmount("15000");
      setMessage("Urgent KYC update required");
    } else if (v.namePattern === "merchant_established") {
      setAmount("250");
      setMessage("");
    } else {
      setAmount("500");
      setMessage("");
    }
  };

  return (
    <div className="bg-white">
      <div className="px-5 pt-4">
        <div
          role="tablist"
          className="grid grid-cols-2 gap-1 rounded-full bg-zinc-100 p-1"
        >
          <TabButton
            active={tab === "manual"}
            onClick={() => setTab("manual")}
            icon={<Pencil className="h-3.5 w-3.5" />}
          >
            Manual entry
          </TabButton>
          <TabButton
            active={tab === "screenshot"}
            onClick={() => setTab("screenshot")}
            icon={<ScanText className="h-3.5 w-3.5" />}
          >
            Paste screenshot
          </TabButton>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {tab === "screenshot" ? (
          <motion.div
            key="screenshot"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            <WhatsAppExtractor onExtracted={handleExtracted} />
          </motion.div>
        ) : (
          <motion.form
            key="manual"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleSubmit}
          >
            {extractedFrom ? (
              <div className="px-5 pt-4">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand)]/8 px-3 py-1 text-[11px] font-medium text-[var(--brand)]">
                  <Sparkles className="h-3 w-3" />
                  {extractedFrom === "mock"
                    ? "Filled from sample screenshot"
                    : "Filled from Gemini Vision"}
                </div>
              </div>
            ) : null}
      <div className="px-5 pt-5">
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-3">
          <div className="h-11 w-11 rounded-full bg-[#F26522]/15 flex items-center justify-center text-[#F26522]">
            <User className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-zinc-900 truncate">
              {displayName || "Payee"}
            </div>
            <input
              value={vpa}
              onChange={(e) => setVpa(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              className="block w-full bg-transparent font-mono text-xs text-zinc-600 focus:outline-none truncate"
              aria-label="Payee UPI ID"
            />
          </div>
          <div className="shrink-0 inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 rounded-full px-2 py-0.5">
            <ShieldCheck className="h-3 w-3" />
            Verified by bank
          </div>
        </div>
      </div>

      <div className="px-5 pt-6 pb-2 text-center">
        <div className="text-[11px] uppercase tracking-wider text-zinc-500">
          Enter amount
        </div>
        <div className="mt-1 flex items-baseline justify-center gap-1">
          <span className="text-3xl text-zinc-400 font-light">₹</span>
          <input
            type="text"
            inputMode="numeric"
            value={amount}
            onChange={(e) =>
              setAmount(e.target.value.replace(/[^0-9]/g, ""))
            }
            placeholder="0"
            className="w-[180px] bg-transparent text-center text-4xl font-semibold tracking-tight text-zinc-900 focus:outline-none placeholder:text-zinc-300"
          />
        </div>
        <div className="mt-3 flex justify-center flex-wrap gap-1.5">
          {DEMO_AMOUNTS.map((a) => (
            <button
              type="button"
              key={a}
              onClick={() => setAmount(String(a))}
              className="rounded-full border border-zinc-200 px-3 py-1 text-[11px] font-medium text-zinc-600 hover:border-[#F26522] hover:text-[#F26522]"
            >
              {formatINR(a)}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 pt-4">
        <label
          htmlFor="message"
          className="text-[11px] uppercase tracking-wider text-zinc-500"
        >
          Remarks (optional)
        </label>
        <input
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Add a note"
          className="mt-1 block w-full border-b border-zinc-200 bg-transparent py-2 text-sm text-zinc-800 placeholder:text-zinc-400 focus:border-[#F26522] focus:outline-none"
        />
      </div>

      <div className="px-5 pt-5">
        <button
          type="submit"
          disabled={!canSubmit || disabled}
          className="w-full rounded-2xl bg-[#F26522] py-4 text-white font-semibold text-base shadow-[0_10px_24px_-10px_rgba(242,101,34,0.65)] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {canSubmit ? `PAY ${formatINR(numericAmount)}` : "PAY"}
        </button>
        <p className="mt-2 text-center text-[10px] text-zinc-500">
          Protected by{" "}
          <span className="font-semibold text-[var(--brand)]">Nazar</span> AI
          safety layer
        </p>
      </div>

      <div className="border-t border-zinc-100 px-5 py-4 mt-4 bg-zinc-50/60">
        <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-2">
          {COPY.input.quickSelect}
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {demoVpas.map((v) => (
            <button
              type="button"
              key={v.vpa}
              onClick={() => handleSelectVpa(v)}
              className="group flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left hover:border-[#F26522] transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-zinc-900 truncate">
                  {v.displayName}
                </div>
                <div className="text-[11px] text-zinc-500 truncate font-mono">
                  {v.vpa}
                </div>
              </div>
              <RiskHint pattern={v.namePattern} reported={v.reportedScam} />
              <ChevronRight className="h-4 w-4 text-zinc-300 group-hover:text-[#F26522] ml-1" />
            </button>
          ))}
        </div>
      </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`relative flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
        active
          ? "bg-white text-[var(--brand)] shadow-sm"
          : "text-zinc-500 hover:text-zinc-700"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

function RiskHint({
  pattern,
  reported,
}: {
  pattern: VpaRecord["namePattern"];
  reported: number;
}) {
  if (
    pattern === "corporate_impersonation" ||
    pattern === "government_impersonation" ||
    pattern === "authority_impersonation" ||
    reported > 10
  ) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="shrink-0"
      >
        <Badge variant="high">High Risk</Badge>
      </motion.div>
    );
  }
  if (pattern === "merchant_new") {
    return (
      <div className="shrink-0">
        <Badge variant="caution">Caution</Badge>
      </div>
    );
  }
  return (
    <div className="shrink-0">
      <Badge variant="safe">Safe</Badge>
    </div>
  );
}
