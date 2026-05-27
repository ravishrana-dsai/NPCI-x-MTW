import type {
  CallEndedReason,
  CallStatusResponse,
  CallStatusValue,
} from "./types";

const VAPI_BASE = "https://api.vapi.ai";

interface VapiTranscriptMessage {
  role?: string;
  message?: string;
  text?: string;
  content?: string;
}

interface VapiCallResponse {
  id: string;
  status?: CallStatusValue;
  endedReason?: CallEndedReason;
  transcript?: string;
  messages?: VapiTranscriptMessage[];
  artifact?: {
    messages?: VapiTranscriptMessage[];
    transcript?: string;
  };
  startedAt?: string;
  endedAt?: string;
}

export function isVapiConfigured(): boolean {
  return Boolean(
    process.env.VAPI_API_KEY &&
      process.env.VAPI_ASSISTANT_ID &&
      process.env.VAPI_PHONE_NUMBER_ID,
  );
}

export async function startCall(
  phoneNumber: string,
  context: { amount: number; vpa: string },
): Promise<{ id: string }> {
  const apiKey = process.env.VAPI_API_KEY;
  if (!apiKey) throw new Error("VAPI_API_KEY is not configured");

  const res = await fetch(`${VAPI_BASE}/call`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      assistantId: process.env.VAPI_ASSISTANT_ID,
      phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID,
      customer: { number: phoneNumber },
      assistantOverrides: {
        variableValues: {
          amount: String(context.amount),
          vpa: context.vpa,
        },
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vapi start call failed (${res.status}): ${text}`);
  }
  return res.json();
}

export async function getCallStatus(callId: string): Promise<CallStatusResponse> {
  const apiKey = process.env.VAPI_API_KEY;
  if (!apiKey) throw new Error("VAPI_API_KEY is not configured");

  const res = await fetch(`${VAPI_BASE}/call/${callId}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vapi status failed (${res.status}): ${text}`);
  }

  const data = (await res.json()) as VapiCallResponse;
  return normaliseStatus(data);
}

function normaliseStatus(data: VapiCallResponse): CallStatusResponse {
  const status: CallStatusValue =
    (data.status as CallStatusValue) ?? "queued";

  let transcript =
    data.transcript ??
    data.artifact?.transcript ??
    "";

  if (!transcript) {
    const messages = data.messages ?? data.artifact?.messages ?? [];
    transcript = messages
      .map((m) => {
        const role = m.role ? `${m.role}: ` : "";
        const text = m.message ?? m.text ?? m.content ?? "";
        return text ? `${role}${text}` : "";
      })
      .filter(Boolean)
      .join("\n");
  }

  let durationSeconds = 0;
  if (data.startedAt) {
    const start = new Date(data.startedAt).getTime();
    const end = data.endedAt ? new Date(data.endedAt).getTime() : Date.now();
    if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
      durationSeconds = Math.round((end - start) / 1000);
    }
  }

  return {
    status,
    transcript,
    endedReason: (data.endedReason ?? null) as CallEndedReason,
    durationSeconds,
  };
}
