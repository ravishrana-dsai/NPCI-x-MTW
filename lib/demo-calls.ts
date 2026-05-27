import type { CallStatusResponse, CallStatusValue } from "./types";

interface DemoCall {
  id: string;
  startedAt: number;
  vpa: string;
  amount: number;
  scenario: "hangup" | "answer" | "silent";
}

const calls = new Map<string, DemoCall>();

function pickScenario(vpa: string): DemoCall["scenario"] {
  const v = vpa.toLowerCase();
  if (
    v.includes("customercare") ||
    v.includes("support") ||
    v.includes("kyc") ||
    v.includes("police") ||
    v.includes("officer") ||
    v.includes("refund")
  ) {
    return "hangup";
  }
  if (v.includes("new.merchant") || v.includes("unknown")) return "silent";
  return "answer";
}

export function startDemoCall(args: {
  vpa: string;
  amount: number;
}): { id: string } {
  const id = `demo_${Math.random().toString(36).slice(2, 10)}`;
  calls.set(id, {
    id,
    startedAt: Date.now(),
    vpa: args.vpa,
    amount: args.amount,
    scenario: pickScenario(args.vpa),
  });
  return { id };
}

const SCRIPTS: Record<DemoCall["scenario"], { timeline: { atMs: number; line: string }[]; endAtMs: number; endedReason: CallStatusResponse["endedReason"] }> = {
  hangup: {
    timeline: [
      { atMs: 1200, line: "assistant: Namaste. This is Nazar, an AI safety system." },
      { atMs: 5000, line: "assistant: A payment is being verified to your number." },
      { atMs: 8500, line: "assistant: Can you state your name and the reason for receiving this?" },
      { atMs: 12500, line: "system: Call ended by recipient." },
    ],
    endAtMs: 13000,
    endedReason: "customer-hangup",
  },
  silent: {
    timeline: [
      { atMs: 1200, line: "assistant: Namaste. This is Nazar, an AI safety system." },
      { atMs: 5000, line: "assistant: Can you state your name and the reason for receiving this?" },
      { atMs: 14500, line: "system: No response detected." },
    ],
    endAtMs: 15000,
    endedReason: "silence-timeout",
  },
  answer: {
    timeline: [
      { atMs: 1200, line: "assistant: Namaste. This is Nazar, an AI safety system." },
      { atMs: 5000, line: "assistant: Can you state your name and the reason for receiving this?" },
      { atMs: 9500, line: "customer: Haan, mera naam Rahul Sharma hai. Main saamaan bech raha hoon." },
      { atMs: 12500, line: "assistant: Dhanyavaad. Verification complete." },
    ],
    endAtMs: 15000,
    endedReason: "assistant-ended-call",
  },
};

export function getDemoCallStatus(callId: string): CallStatusResponse | null {
  const call = calls.get(callId);
  if (!call) return null;

  const elapsed = Date.now() - call.startedAt;
  const script = SCRIPTS[call.scenario];

  const linesSoFar = script.timeline.filter((t) => elapsed >= t.atMs).map((t) => t.line);
  const transcript = linesSoFar.join("\n");

  let status: CallStatusValue;
  let endedReason: CallStatusResponse["endedReason"] = null;
  if (elapsed < 1000) status = "ringing";
  else if (elapsed < script.endAtMs) status = "in-progress";
  else {
    status = "ended";
    endedReason = script.endedReason;
  }

  const durationSeconds = Math.min(
    Math.round(elapsed / 1000),
    Math.round(script.endAtMs / 1000),
  );

  return {
    status,
    transcript,
    endedReason,
    durationSeconds,
  };
}

setInterval(() => {
  const cutoff = Date.now() - 5 * 60_000;
  for (const [id, call] of calls.entries()) {
    if (call.startedAt < cutoff) calls.delete(id);
  }
}, 60_000).unref?.();
