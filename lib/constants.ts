export const APP_NAME = "Nazar";
export const APP_TAGLINE = "Ek nazar, har payment se pehle.";
export const APP_DESCRIPTION =
  "AI safety overlay for UPI payments. Catches scams the bank can't.";

export const COPY = {
  hero: {
    badge: "Concept Demo",
    title: "Tap pay. We watch the gap.",
    subtitle:
      "Nazar overlays a risk verdict on every UPI push payment — VPA age, velocity, name pattern, prior scam reports — and calls the payee for high-risk ones.",
  },
  input: {
    vpaLabel: "Payee UPI ID",
    vpaPlaceholder: "e.g. customercare.help@upi",
    amountLabel: "Amount (₹)",
    amountPlaceholder: "0",
    messageLabel: "Message from payee (optional)",
    messagePlaceholder: "e.g. Urgent KYC update required",
    cta: "Run Nazar Check",
    quickSelect: "Try a demo VPA",
  },
  analyzing: {
    title: "Nazar is analyzing this VPA…",
    subtitle:
      "Checking VPA age, velocity, name pattern, and prior scam reports.",
    steps: [
      "Fetching VPA metadata",
      "Cross-referencing scam reports",
      "Running name pattern model",
      "Computing risk score",
    ],
  },
  verdict: {
    safe: {
      headline: "Safe to pay",
      sub: "Nothing unusual detected on this VPA.",
    },
    caution: {
      headline: "Verify before paying",
      sub: "Nazar found signals worth a quick check.",
    },
    highRisk: {
      headline: "High risk — verify or block",
      sub: "Nazar wants to call this payee before your money moves.",
    },
  },
  call: {
    ringingTitle: "Calling the payee…",
    ringingSub: "Nazar is asking them to confirm name and reason.",
    liveTranscript: "Live transcript",
    timer: "Call duration",
    cancel: "Cancel call",
  },
  blocked: {
    title: "Payment blocked",
    sub: "Nazar couldn't verify the payee. Your money is safe.",
    cta: "Run another check",
  },
  proceed: {
    title: "Payment cleared",
    sub: "Payee verified. You can complete the transaction in your UPI app.",
    cta: "Run another check",
  },
} as const;

export const COLORS = {
  brand: "#0B1437",
  brandLight: "#1F2A6B",
  accent: "#FFB020",
  safe: "#10B981",
  caution: "#F59E0B",
  highRisk: "#EF4444",
} as const;

export const RISK_LEVEL_LABEL: Record<
  "SAFE" | "CAUTION" | "HIGH_RISK",
  string
> = {
  SAFE: "Safe",
  CAUTION: "Caution",
  HIGH_RISK: "High Risk",
};

export const DEMO_AMOUNTS = [500, 5000, 15000, 50000] as const;

export const VAPI_POLL_INTERVAL_MS = 1500;
export const VAPI_MAX_POLL_MS = 45000;

export const RUPEES_SAVED_FALLBACK = 15000;
