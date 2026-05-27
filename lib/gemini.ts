import { GoogleGenerativeAI } from "@google/generative-ai";
import type { AnalyzeResponse, VpaRecord } from "./types";

const MODEL_ID = process.env.GEMINI_MODEL || "gemini-2.0-flash-exp";

const SYSTEM_PROMPT = `You are Nazar, an AI safety analyst for UPI payments in India.
Given a VPA's metadata and the payment context, produce a risk analysis.

Output ONLY valid JSON in this exact schema:
{
  "riskScore": <number 0-100>,
  "riskLevel": "SAFE" | "CAUTION" | "HIGH_RISK",
  "reasons": [<3 short strings, max 70 chars each, English>],
  "recommendation": "PROCEED" | "VERIFY" | "BLOCK",
  "coercionPhrases": [<exact phrases found in the message, max 5>]
}

Risk weighting:
- VPA age under 30 days: +20 risk
- VPA age under 7 days: +40 risk
- Velocity over 50 unique senders in 7 days: +25 risk
- Prior scam reports > 0: +30 risk (cap at +50)
- Name pattern impersonation (corporate/government/authority): +35 risk
- Amount above ₹10,000 to unfamiliar VPA: +10 risk
- Urgent/coercive language in message: +15 risk
- Non-empty coercionPhrases: ensures at least CAUTION level
- Established merchant pattern with long history: deduct points (allow safe verdict)
- Personal VPA with long history and no reports: deduct points

Levels:
- 0-30 = SAFE, recommendation PROCEED
- 31-65 = CAUTION, recommendation VERIFY
- 66-100 = HIGH_RISK, recommendation BLOCK

Scan the message context for coercive scam-language patterns and populate coercionPhrases with the exact substrings found (verbatim, lowercased, no quotes):
- Urgency: "urgent", "immediately", "abhi", "turant", "right now", "expire"
- Threats: "block account", "freeze", "legal action", "police case", "arrest", "warrant", "fine"
- Authority impersonation: "kyc", "rbi", "income tax", "cbi", "court", "tax department"
- False reward: "refund", "cashback", "lottery", "prize", "you have won", "reward"
- Credential phishing: "otp", "share otp", "send otp", "verify otp"
If no message or no matches, return an empty array.

CRITICAL WORDING RULES for the "reasons" array:
- "uniqueSenders7d" is the count of unique senders since VPA registration, capped at 7 days. If "registeredDays" < 7, phrase the velocity reason using the actual VPA age (e.g. "89 senders in just 4 days"), never claim "in 7 days".
- Each reason must be internally consistent with the other facts (do not contradict the VPA age).
- Pick the 3 most important signals, plainly stated, no jargon.

Never include markdown, code fences, or commentary — only the JSON object.`;

const COERCION_PATTERNS: Array<{ phrase: string; regex: RegExp }> = [
  { phrase: "urgent", regex: /\burgent(?:ly)?\b/i },
  { phrase: "immediately", regex: /\bimmediately\b/i },
  { phrase: "right now", regex: /\bright now\b/i },
  { phrase: "abhi", regex: /\babhi\b/i },
  { phrase: "turant", regex: /\bturant\b/i },
  { phrase: "expire", regex: /\bexpir(?:e|ing|es|ed)\b/i },
  { phrase: "block account", regex: /\bblock(?:ed|ing)?\s+account\b/i },
  { phrase: "freeze", regex: /\bfreez(?:e|ing|ed)\b/i },
  { phrase: "legal action", regex: /\blegal action\b/i },
  { phrase: "police case", regex: /\bpolice case\b/i },
  { phrase: "arrest", regex: /\barrest(?:ed|ing)?\b/i },
  { phrase: "warrant", regex: /\bwarrant\b/i },
  { phrase: "fine", regex: /\bfine\b/i },
  { phrase: "kyc", regex: /\bkyc\b/i },
  { phrase: "rbi", regex: /\brbi\b/i },
  { phrase: "income tax", regex: /\bincome tax\b/i },
  { phrase: "cbi", regex: /\bcbi\b/i },
  { phrase: "court", regex: /\bcourt\b/i },
  { phrase: "refund", regex: /\brefund\b/i },
  { phrase: "cashback", regex: /\bcashback\b/i },
  { phrase: "lottery", regex: /\blottery\b/i },
  { phrase: "prize", regex: /\bprize\b/i },
  { phrase: "you have won", regex: /\byou have won\b/i },
  { phrase: "otp", regex: /\botp\b/i },
  { phrase: "share otp", regex: /\bshare otp\b/i },
];

function detectCoercionPhrases(message?: string): string[] {
  if (!message) return [];
  const found = new Set<string>();
  for (const { phrase, regex } of COERCION_PATTERNS) {
    if (regex.test(message)) found.add(phrase);
    if (found.size >= 5) break;
  }
  return Array.from(found);
}

interface AnalyzeInput {
  vpa: string;
  amount: number;
  message?: string;
  vpaMeta: VpaRecord;
}

function fallbackAnalysis(input: AnalyzeInput): Omit<AnalyzeResponse, "vpaMeta"> {
  let score = 0;
  const reasons: string[] = [];
  const meta = input.vpaMeta;

  const lookbackDays = Math.min(7, Math.max(1, meta.registeredDays));
  const windowLabel =
    meta.registeredDays >= 7
      ? "the past week"
      : meta.registeredDays === 1
        ? "just 1 day"
        : `just ${meta.registeredDays} days`;

  if (meta.registeredDays < 7) {
    score += 40;
    reasons.push(
      meta.registeredDays === 1
        ? `Brand new VPA — registered yesterday`
        : `Brand new VPA — only ${meta.registeredDays} days old`,
    );
  } else if (meta.registeredDays < 30) {
    score += 20;
    reasons.push(`VPA only ${meta.registeredDays} days old`);
  }

  if (
    meta.uniqueSenders7d > 50 &&
    meta.namePattern !== "merchant_established"
  ) {
    score += 25;
    reasons.push(
      `${meta.uniqueSenders7d} different senders in ${windowLabel}`,
    );
  } else if (
    meta.uniqueSenders7d / lookbackDays > 15 &&
    meta.namePattern !== "merchant_established"
  ) {
    score += 15;
    reasons.push(
      `~${Math.round(meta.uniqueSenders7d / lookbackDays)} senders per day — unusual velocity`,
    );
  }

  if (meta.reportedScam > 0) {
    score += Math.min(30 + meta.reportedScam, 50);
    reasons.push(
      meta.reportedScam === 1
        ? `1 prior scam report on this VPA`
        : `${meta.reportedScam} prior scam reports on this VPA`,
    );
  }

  if (
    meta.namePattern === "corporate_impersonation" ||
    meta.namePattern === "government_impersonation" ||
    meta.namePattern === "authority_impersonation"
  ) {
    score += 35;
    reasons.push(`Display name matches a known impersonation pattern`);
  }

  if (input.amount > 10000 && meta.namePattern === "unknown") {
    score += 10;
    reasons.push(`High amount to an unfamiliar VPA`);
  }

  const coercionPhrases = detectCoercionPhrases(input.message);
  if (coercionPhrases.length > 0) {
    score += 15;
    const preview = coercionPhrases
      .slice(0, 2)
      .map((p) => `"${p}"`)
      .join(", ");
    reasons.push(`Coercive language in message: ${preview}`);
  }

  if (meta.namePattern === "merchant_established" && meta.reportedScam === 0) {
    score = Math.max(0, score - 25);
  }
  if (meta.namePattern === "personal" && meta.reportedScam === 0 && meta.registeredDays > 365) {
    score = Math.max(0, score - 20);
  }

  score = Math.max(0, Math.min(100, score));

  const candidates: string[] = [];
  if (meta.namePattern === "merchant_established") {
    candidates.push(
      `Established merchant, active for ${Math.round(meta.registeredDays / 30)}+ months`,
      `${meta.uniqueSenders7d} repeat customers in the past week`,
      "Zero scam reports against this VPA",
    );
  } else if (meta.namePattern === "personal") {
    candidates.push(
      `Personal VPA, active for ${Math.round(meta.registeredDays / 30)}+ months`,
      "Clean history — no scam reports",
      `Normal volume: ${meta.uniqueSenders7d} senders in the past week`,
    );
  } else if (meta.namePattern === "merchant_new") {
    candidates.push(
      `Merchant registered ${meta.registeredDays} days ago`,
      `Low volume: ${meta.uniqueSenders7d} senders so far`,
      "No scam reports yet, but limited history",
    );
  } else {
    candidates.push(
      "No prior scam reports against this VPA",
      `VPA active for ${meta.registeredDays} days`,
      "Standard transaction pattern",
    );
  }

  for (const c of candidates) {
    if (reasons.length >= 3) break;
    if (!reasons.includes(c)) reasons.push(c);
  }

  const trimmed = reasons.slice(0, 3).map((r) => r.slice(0, 80));

  let level: AnalyzeResponse["riskLevel"];
  let recommendation: AnalyzeResponse["recommendation"];
  if (score <= 30) {
    level = "SAFE";
    recommendation = "PROCEED";
  } else if (score <= 65) {
    level = "CAUTION";
    recommendation = "VERIFY";
  } else {
    level = "HIGH_RISK";
    recommendation = "BLOCK";
  }

  return {
    riskScore: score,
    riskLevel: level,
    reasons: trimmed,
    recommendation,
    coercionPhrases,
  };
}

function extractJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1);
  return trimmed;
}

export async function analyzeRisk(input: AnalyzeInput): Promise<AnalyzeResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  const base = fallbackAnalysis(input);

  if (!apiKey) {
    return { ...base, vpaMeta: input.vpaMeta };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL_ID,
      generationConfig: { responseMimeType: "application/json" },
      systemInstruction: SYSTEM_PROMPT,
    });

    const userPrompt = `VPA: ${input.vpa}
Display name: ${input.vpaMeta.displayName}
Registered: ${input.vpaMeta.registeredDays} days ago
Unique senders last 7 days: ${input.vpaMeta.uniqueSenders7d}
Total received last 7 days: ₹${input.vpaMeta.totalReceived7d}
Prior scam reports: ${input.vpaMeta.reportedScam}
Name pattern: ${input.vpaMeta.namePattern}
Payment amount: ₹${input.amount}
Message context: ${input.message?.trim() || "(none)"}`;

    const result = await model.generateContent(userPrompt);
    const text = result.response.text();
    const parsed = JSON.parse(extractJson(text)) as Omit<
      AnalyzeResponse,
      "vpaMeta"
    >;

    const safeReasons = Array.isArray(parsed.reasons)
      ? parsed.reasons.slice(0, 3).map((r) => String(r).slice(0, 80))
      : base.reasons;

    const llmPhrases = Array.isArray(parsed.coercionPhrases)
      ? parsed.coercionPhrases
          .slice(0, 5)
          .map((p) => String(p).toLowerCase().trim())
          .filter(Boolean)
      : [];
    const mergedPhrases = Array.from(
      new Set([...llmPhrases, ...base.coercionPhrases]),
    ).slice(0, 5);

    return {
      riskScore: clamp(Number(parsed.riskScore) || base.riskScore, 0, 100),
      riskLevel: parsed.riskLevel ?? base.riskLevel,
      reasons: safeReasons,
      recommendation: parsed.recommendation ?? base.recommendation,
      coercionPhrases: mergedPhrases,
      vpaMeta: input.vpaMeta,
    };
  } catch (err) {
    console.error("[gemini] falling back to rule-based analysis:", err);
    return { ...base, vpaMeta: input.vpaMeta };
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
