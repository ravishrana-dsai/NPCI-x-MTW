import { NextResponse } from "next/server";
import { isVapiConfigured } from "@/lib/vapi";
import type { ServiceStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash-exp";

  const status: ServiceStatus = {
    analyze: {
      mode: hasGemini ? "gemini" : "rules",
      model: hasGemini ? model : null,
    },
    extract: {
      mode: hasGemini ? "gemini-vision" : "mock",
      model: hasGemini ? model : null,
    },
    call: {
      mode: isVapiConfigured() ? "vapi" : "demo",
    },
  };

  return NextResponse.json(status);
}
