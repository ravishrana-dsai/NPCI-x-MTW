import { NextRequest, NextResponse } from "next/server";
import { analyzeRisk } from "@/lib/gemini";
import { findOrSynthesizeVpa } from "@/lib/vpa-db";
import type { AnalyzeRequest } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: AnalyzeRequest;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body?.vpa || typeof body.vpa !== "string") {
    return NextResponse.json({ error: "vpa is required" }, { status: 400 });
  }
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "amount must be a positive number" },
      { status: 400 },
    );
  }

  const vpaMeta = findOrSynthesizeVpa(body.vpa);

  try {
    const verdict = await analyzeRisk({
      vpa: vpaMeta.vpa,
      amount,
      message: body.message,
      vpaMeta,
    });
    return NextResponse.json(verdict);
  } catch (err) {
    console.error("[/api/analyze] error:", err);
    return NextResponse.json(
      { error: "Analysis failed" },
      { status: 500 },
    );
  }
}
