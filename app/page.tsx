"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Database, Eye, PlayCircle, ShieldCheck } from "lucide-react";
import { NazarLogo } from "@/components/NazarLogo";
import { ServiceStatus } from "@/components/ServiceStatus";
import { LiveDemoTab } from "@/components/LiveDemoTab";
import { ConceptTab } from "@/components/ConceptTab";
import { DataAccessTab } from "@/components/DataAccessTab";
import { COPY } from "@/lib/constants";

type TabId = "demo" | "concept" | "data";

const TABS: { id: TabId; label: string; icon: typeof PlayCircle }[] = [
  { id: "demo", label: "Live demo", icon: PlayCircle },
  { id: "concept", label: "Concept", icon: Eye },
  { id: "data", label: "Data access", icon: Database },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("demo");

  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="absolute inset-0 bg-grid pointer-events-none opacity-40" />

      <header className="relative z-20 px-4 sm:px-8 py-5 flex items-center justify-between max-w-5xl mx-auto w-full">
        <button
          type="button"
          onClick={() => setActiveTab("demo")}
          className="flex items-center"
          aria-label="Nazar — go to live demo"
        >
          <NazarLogo size={32} withWordmark />
        </button>
        <div className="flex items-center gap-2">
          <ServiceStatus />
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/70 backdrop-blur px-3 py-1 text-[10px] uppercase tracking-wider text-zinc-600">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            MTW × NPCI 2026
          </span>
        </div>
      </header>

      <nav
        aria-label="Sections"
        className="relative z-20 px-4 sm:px-8 max-w-5xl mx-auto w-full"
      >
        <div className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white/80 backdrop-blur p-1 shadow-sm">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                  isActive
                    ? "text-white"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-full bg-[var(--brand)]"
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 32,
                    }}
                  />
                ) : null}
                <Icon className="h-3.5 w-3.5 relative" />
                <span className="relative">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pb-12 pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            {activeTab === "demo" ? <LiveDemoTab /> : null}
            {activeTab === "concept" ? <ConceptTab /> : null}
            {activeTab === "data" ? <DataAccessTab /> : null}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="relative z-10 max-w-3xl mx-auto w-full px-4 sm:px-8 pb-8 text-center">
        <div className="inline-flex items-center gap-2 text-xs text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>
            {COPY.hero.badge} · no real bank linking · for{" "}
            <span className="font-mono">#AIInDigitalPayments</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
