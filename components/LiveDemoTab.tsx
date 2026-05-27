"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NazarLogo } from "@/components/NazarLogo";
import { PaymentInput } from "@/components/PaymentInput";
import { AnalyzingScreen } from "@/components/AnalyzingScreen";
import { RiskVerdict } from "@/components/RiskVerdict";
import { VoiceVerifyCall } from "@/components/VoiceVerifyCall";
import { BlockedScreen } from "@/components/BlockedScreen";
import { BhimShell } from "@/components/BhimShell";
import { PhoneNumberDialog } from "@/components/PhoneNumberDialog";
import { COPY } from "@/lib/constants";
import type {
  AnalyzeResponse,
  AppState,
  CallResult,
  StartCallResponse,
} from "@/lib/types";

export function LiveDemoTab() {
  const [state, setState] = useState<AppState>({ phase: "INPUT" });
  const [amount, setAmount] = useState<number>(0);
  const [pendingVpa, setPendingVpa] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const reset = useCallback(() => {
    setError(null);
    setState({ phase: "INPUT" });
  }, []);

  const handleAnalyze = useCallback(
    async (input: { vpa: string; amount: number; message?: string }) => {
      setError(null);
      setAmount(input.amount);
      setPendingVpa(input.vpa);
      setState({
        phase: "ANALYZING",
        vpa: input.vpa,
        amount: input.amount,
        message: input.message,
      });

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) throw new Error(await res.text());
        const data = (await res.json()) as AnalyzeResponse;
        setState({ phase: "VERDICT", verdict: data });
      } catch (err) {
        console.error(err);
        setError("Couldn't analyze this VPA. Please try again.");
        setState({ phase: "INPUT" });
      }
    },
    [],
  );

  const requestCall = useCallback(() => {
    setDialogOpen(true);
  }, []);

  const startCall = useCallback(
    async (phoneNumber: string) => {
      setDialogOpen(false);
      if (state.phase !== "VERDICT") return;
      try {
        const res = await fetch("/api/call/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            vpa: pendingVpa,
            amount,
            phoneNumber,
          }),
        });
        if (!res.ok) throw new Error(await res.text());
        const data = (await res.json()) as StartCallResponse;
        setState({
          phase: "CALLING",
          callId: data.callId,
          verdict: state.verdict,
        });
      } catch (err) {
        console.error(err);
        setError("Couldn't start the verification call.");
      }
    },
    [amount, pendingVpa, state],
  );

  const handleCallEnded = useCallback(
    (result: CallResult) => {
      if (state.phase !== "CALLING") return;
      const finalPhase =
        result.verdict === "VERIFIED" ? "PROCEED" : "BLOCKED";
      setState({ phase: finalPhase, verdict: state.verdict, result });
    },
    [state],
  );

  const handleSkip = useCallback(() => {
    if (state.phase !== "VERDICT") return;
    const next: AppState =
      state.verdict.riskLevel === "HIGH_RISK"
        ? { phase: "BLOCKED", verdict: state.verdict }
        : { phase: "PROCEED", verdict: state.verdict };
    setState(next);
  }, [state]);

  const overlayActive = state.phase !== "INPUT";

  return (
    <div className="grid lg:grid-cols-[1fr_minmax(360px,400px)] gap-10 items-start">
      <section className="order-2 lg:order-1 lg:pt-8">
        <Hero />
        {error ? (
          <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}
        <FeatureList />
      </section>

      <section className="order-1 lg:order-2 lg:sticky lg:top-8">
        <BhimShell title="Send Money">
          <div className="relative">
            <PaymentInput onSubmit={handleAnalyze} disabled={overlayActive} />

            <AnimatePresence>
              {overlayActive ? (
                <motion.div
                  key="dim"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/35 backdrop-blur-[1px] z-10"
                />
              ) : null}
            </AnimatePresence>

            <AnimatePresence>
              {overlayActive ? (
                <motion.div
                  key="sheet"
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 260, damping: 30 }}
                  className="absolute inset-x-0 bottom-0 z-20 rounded-t-3xl bg-white shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.25)] max-h-[88%] overflow-hidden flex flex-col"
                >
                  <div className="flex justify-center pt-3 pb-1 shrink-0">
                    <div className="h-1 w-10 rounded-full bg-zinc-200" />
                  </div>
                  <div className="flex items-center gap-2 px-5 pb-2 shrink-0">
                    <NazarLogo size={20} />
                    <span className="text-[11px] uppercase tracking-wider text-[var(--brand)] font-semibold">
                      Nazar safety check
                    </span>
                  </div>

                  <div className="overflow-y-auto px-4 pb-5">
                    <AnimatePresence mode="wait">
                      {state.phase === "ANALYZING" ? (
                        <PhaseFrame key="analyzing">
                          <AnalyzingScreen />
                        </PhaseFrame>
                      ) : null}

                      {state.phase === "VERDICT" ? (
                        <PhaseFrame key="verdict">
                          <RiskVerdict
                            verdict={state.verdict}
                            amount={amount}
                            onVerify={requestCall}
                            onSkip={handleSkip}
                            onReset={reset}
                          />
                        </PhaseFrame>
                      ) : null}

                      {state.phase === "CALLING" ? (
                        <PhaseFrame key="calling">
                          <VoiceVerifyCall
                            callId={state.callId}
                            verdict={state.verdict}
                            onEnded={handleCallEnded}
                            onCancel={() =>
                              handleCallEnded({
                                status: "ended",
                                transcript: "",
                                endedReason: "customer-hangup",
                                durationSeconds: 0,
                                verdict: "UNVERIFIED",
                              })
                            }
                          />
                        </PhaseFrame>
                      ) : null}

                      {state.phase === "BLOCKED" ||
                      state.phase === "PROCEED" ? (
                        <PhaseFrame key="final">
                          <BlockedScreen
                            outcome={state.phase}
                            verdict={state.verdict}
                            amount={amount}
                            result={
                              "result" in state ? state.result : undefined
                            }
                            onReset={reset}
                          />
                        </PhaseFrame>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </BhimShell>
      </section>

      <PhoneNumberDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={startCall}
      />
    </div>
  );
}

function Hero() {
  return (
    <section className="mb-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand)]/8 px-3 py-1 text-[10px] uppercase tracking-wider text-[var(--brand)] mb-3">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
        {COPY.hero.badge}
      </div>
      <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-zinc-900 leading-[1.05]">
        {COPY.hero.title}
      </h1>
      <p className="mt-3 text-sm sm:text-base text-zinc-600 max-w-xl">
        {COPY.hero.subtitle}
      </p>
    </section>
  );
}

function FeatureList() {
  const items = [
    {
      title: "Risk verdict before tap-pay",
      body: "VPA age, velocity, name pattern, scam reports — surfaced as a clear Safe / Caution / High-risk verdict.",
    },
    {
      title: "Real outbound voice call",
      body: "For high-risk payees, Nazar calls the recipient in Hinglish and asks them to confirm name and intent.",
    },
    {
      title: "Block when verification fails",
      body: "If the payee hangs up, stays silent, or doesn't answer, the payment is blocked before any money moves.",
    },
  ];
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li
          key={item.title}
          className="rounded-2xl border border-zinc-200/80 bg-white p-4"
        >
          <p className="text-sm font-semibold text-zinc-900">{item.title}</p>
          <p className="mt-1 text-sm text-zinc-600 leading-relaxed">
            {item.body}
          </p>
        </li>
      ))}
    </ul>
  );
}

function PhaseFrame({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
