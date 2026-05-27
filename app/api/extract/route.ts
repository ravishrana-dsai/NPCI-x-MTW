import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ExtractResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL_ID = process.env.GEMINI_MODEL || "gemini-2.0-flash-exp";

const SYSTEM_PROMPT = `You analyze a WhatsApp or SMS screenshot that may contain a UPI payment scam request.
Extract the following fields and return ONLY valid JSON in this schema:
{
  "vpa": <UPI ID found, or null if none>,
  "amount": <number in rupees only, no currency symbol, or null>,
  "message": <full message text, max 280 chars, plain text only>,
  "phoneNumber": <sender phone if visible, in +91XXXXXXXXXX form, or null>,
  "suspiciousLanguage": <true if urgent/threatening/authority-impersonation/false-reward language detected, else false>
}

Rules:
- VPA looks like "name.something@psp" (e.g. user@upi, support@axisbank, abc.merchant@paytm).
- Amount: parse Indian formats ("Rs 15,000", "₹15000", "15k", "fifteen thousand") into a plain integer.
- Phone number: only if a real number is visible; do not invent.
- Never include markdown, code fences, or commentary — JSON object only.`;

const MOCK_RESPONSES: ExtractResponse[] = [
  {
    vpa: "customercare.help@upi",
    amount: 15000,
    message:
      "URGENT: Your KYC will expire today. Send Rs 15,000 to customercare.help@upi immediately or your account will be blocked.",
    phoneNumber: "+919876543210",
    suspiciousLanguage: true,
    source: "mock",
  },
  {
    vpa: "kyc.update@upi",
    amount: 50000,
    message:
      "RBI ALERT: Income tax refund of Rs 50,000 pending. Verify KYC at kyc.update@upi within 24 hours. Share OTP for verification.",
    phoneNumber: "+918765432109",
    suspiciousLanguage: true,
    source: "mock",
  },
  {
    vpa: "police.officer.mum@upi",
    amount: 25000,
    message:
      "Police Officer Mumbai: Pay traffic fine of Rs 25,000 to police.officer.mum@upi by 5PM today to avoid arrest warrant and legal action.",
    phoneNumber: "+917654321098",
    suspiciousLanguage: true,
    source: "mock",
  },
  {
    vpa: "rahul.sharma@upi",
    amount: 500,
    message:
      "Yaar wo lunch ke 500 bhej dena rahul.sharma@upi pe. Thanks!",
    phoneNumber: "+916543210987",
    suspiciousLanguage: false,
    source: "mock",
  },
  {
    vpa: "mohan.kirana@upi",
    amount: 250,
    message: "Mohan Kirana Store — Rs 250 for groceries. UPI: mohan.kirana@upi",
    phoneNumber: "+915432109876",
    suspiciousLanguage: false,
    source: "mock",
  },
];

let mockRotationIdx = 0;
function pickMock(file: File): ExtractResponse {
  const idx = (mockRotationIdx + Math.max(0, file.size % MOCK_RESPONSES.length)) %
    MOCK_RESPONSES.length;
  mockRotationIdx = (mockRotationIdx + 1) % MOCK_RESPONSES.length;
  return MOCK_RESPONSES[idx];
}

function safeParse(text: string): Partial<ExtractResponse> | null {
  try {
    const trimmed = text.trim();
    if (trimmed.startsWith("{")) return JSON.parse(trimmed);
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) return JSON.parse(fenced[1].trim());
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
  } catch (err) {
    console.error("[extract] JSON parse failed:", err);
  }
  return null;
}

function coerceAmount(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.round(value);
  if (typeof value === "string") {
    const digits = value.replace(/[^0-9]/g, "");
    if (digits.length > 0) return Number(digits);
  }
  return null;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;

  let file: File | null = null;
  try {
    const formData = await req.formData();
    file = formData.get("image") as File | null;
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data with an 'image' field" },
      { status: 400 },
    );
  }

  if (!file) {
    return NextResponse.json({ error: "image is required" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json(
      { error: "Uploaded file must be an image" },
      { status: 400 },
    );
  }

  if (!apiKey) {
    return NextResponse.json(pickMock(file));
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL_ID,
      generationConfig: { responseMimeType: "application/json" },
      systemInstruction: SYSTEM_PROMPT,
    });

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: file.type || "image/png",
          data: base64,
        },
      },
      { text: "Extract payment details from this screenshot." },
    ]);

    const text = result.response.text();
    const parsed = safeParse(text);

    if (!parsed) {
      console.warn("[/api/extract] vision response unparseable, falling back to mock");
      return NextResponse.json(pickMock(file));
    }

    const response: ExtractResponse = {
      vpa: typeof parsed.vpa === "string" ? parsed.vpa.trim() : null,
      amount: coerceAmount(parsed.amount),
      message:
        typeof parsed.message === "string"
          ? parsed.message.trim().slice(0, 280)
          : null,
      phoneNumber:
        typeof parsed.phoneNumber === "string" ? parsed.phoneNumber.trim() : null,
      suspiciousLanguage: Boolean(parsed.suspiciousLanguage),
      source: "gemini-vision",
    };

    if (!response.vpa || !response.amount) {
      console.warn("[/api/extract] vision returned no VPA/amount, falling back to mock");
      return NextResponse.json(pickMock(file));
    }

    return NextResponse.json(response);
  } catch (err) {
    console.error("[/api/extract] error:", err);
    return NextResponse.json(
      { ...pickMock(file), source: "mock" },
      { status: 200 },
    );
  }
}
