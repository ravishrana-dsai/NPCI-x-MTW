"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, FlaskConical, Sparkles } from "lucide-react";
import type { ServiceStatus as ServiceStatusType } from "@/lib/types";

const LABELS: Record<string, { live: string; fallback: string }> = {
  analyze: { live: "Gemini risk engine", fallback: "Rule-based engine" },
  extract: {
    live: "Gemini Vision",
    fallback: "Demo screenshots",
  },
  call: { live: "Vapi live call", fallback: "Simulated call" },
};

export function ServiceStatus() {
  const [status, setStatus] = useState<ServiceStatusType | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ServiceStatusType | null) => {
        if (!cancelled && data) setStatus(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!status) return null;

  const rows: Array<{
    key: keyof ServiceStatusType;
    isLive: boolean;
    detail?: string;
  }> = [
    {
      key: "analyze",
      isLive: status.analyze.mode === "gemini",
      detail: status.analyze.model ?? undefined,
    },
    {
      key: "extract",
      isLive: status.extract.mode === "gemini-vision",
      detail: status.extract.model ?? undefined,
    },
    { key: "call", isLive: status.call.mode === "vapi" },
  ];

  const liveCount = rows.filter((r) => r.isLive).length;
  const allLive = liveCount === rows.length;
  const summaryIcon = allLive ? Sparkles : FlaskConical;
  const SummaryIcon = summaryIcon;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/80 backdrop-blur px-3 py-1 text-[10px] uppercase tracking-wider text-zinc-600 hover:border-zinc-300"
        aria-expanded={open}
      >
        <SummaryIcon
          className={`h-3 w-3 ${
            allLive ? "text-[var(--brand)]" : "text-[var(--accent)]"
          }`}
        />
        <span>
          {allLive
            ? "All systems live"
            : liveCount === 0
              ? "Demo mode"
              : `${liveCount}/${rows.length} live`}
        </span>
        <ChevronDown
          className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-full mt-2 z-50 w-[260px] rounded-2xl border border-zinc-200 bg-white shadow-xl p-3"
          >
            <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-2">
              System status
            </p>
            <ul className="space-y-2">
              {rows.map((row) => {
                const label = LABELS[row.key];
                return (
                  <li
                    key={row.key}
                    className="flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-800 capitalize">
                        {row.key}
                      </p>
                      <p className="text-zinc-500 truncate">
                        {row.isLive ? label.live : label.fallback}
                        {row.detail ? ` (${row.detail})` : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        row.isLive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          row.isLive ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                      />
                      {row.isLive ? "Live" : "Demo"}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[10px] text-zinc-500 leading-relaxed">
              Demo paths run entirely on rule engines + simulated calls. No
              external key required to run the full flow.
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
