export type NamePattern =
  | "corporate_impersonation"
  | "government_impersonation"
  | "authority_impersonation"
  | "merchant_new"
  | "merchant_established"
  | "personal"
  | "unknown";

export interface VpaRecord {
  vpa: string;
  displayName: string;
  registeredDays: number;
  uniqueSenders7d: number;
  totalReceived7d: number;
  reportedScam: number;
  namePattern: NamePattern;
}

export type RiskLevel = "SAFE" | "CAUTION" | "HIGH_RISK";
export type Recommendation = "PROCEED" | "VERIFY" | "BLOCK";

export interface AnalyzeRequest {
  vpa: string;
  amount: number;
  message?: string;
}

export interface AnalyzeResponse {
  riskScore: number;
  riskLevel: RiskLevel;
  reasons: string[];
  recommendation: Recommendation;
  coercionPhrases: string[];
  vpaMeta: VpaRecord;
}

export interface ExtractResponse {
  vpa: string | null;
  amount: number | null;
  message: string | null;
  phoneNumber: string | null;
  suspiciousLanguage: boolean;
  source?: "gemini-vision" | "mock";
}

export interface ServiceStatus {
  analyze: {
    mode: "gemini" | "rules";
    model: string | null;
  };
  extract: {
    mode: "gemini-vision" | "mock";
    model: string | null;
  };
  call: {
    mode: "vapi" | "demo";
  };
}

export interface StartCallRequest {
  vpa: string;
  amount: number;
  phoneNumber: string;
}

export interface StartCallResponse {
  callId: string;
}

export type CallStatusValue =
  | "queued"
  | "ringing"
  | "in-progress"
  | "ended"
  | "forwarding";

export type CallEndedReason =
  | "customer-hangup"
  | "assistant-ended-call"
  | "no-answer"
  | "customer-did-not-answer"
  | "silence-timeout"
  | "exceeded-max-duration"
  | null;

export interface CallStatusResponse {
  status: CallStatusValue;
  transcript: string;
  endedReason: CallEndedReason;
  durationSeconds: number;
}

export type CallVerdict = "VERIFIED" | "UNVERIFIED";

export interface CallResult {
  status: CallStatusValue;
  transcript: string;
  endedReason: CallEndedReason;
  durationSeconds: number;
  verdict: CallVerdict;
}

export type AppState =
  | { phase: "INPUT" }
  | { phase: "ANALYZING"; vpa: string; amount: number; message?: string }
  | { phase: "VERDICT"; verdict: AnalyzeResponse }
  | { phase: "CALLING"; callId: string; verdict: AnalyzeResponse }
  | { phase: "CALL_ENDED"; result: CallResult; verdict: AnalyzeResponse }
  | { phase: "BLOCKED"; verdict: AnalyzeResponse; result?: CallResult }
  | { phase: "PROCEED"; verdict: AnalyzeResponse; result?: CallResult };
