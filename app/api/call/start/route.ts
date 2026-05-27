import { NextRequest, NextResponse } from "next/server";
import { isVapiConfigured, startCall } from "@/lib/vapi";
import { startDemoCall } from "@/lib/demo-calls";
import type { StartCallRequest } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: StartCallRequest;
  try {
    body = (await req.json()) as StartCallRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body?.vpa || !body?.phoneNumber || !body?.amount) {
    return NextResponse.json(
      { error: "vpa, amount, and phoneNumber are required" },
      { status: 400 },
    );
  }

  try {
    if (isVapiConfigured()) {
      const result = await startCall(body.phoneNumber, {
        amount: Number(body.amount),
        vpa: body.vpa,
      });
      return NextResponse.json({ callId: result.id, mode: "vapi" });
    }

    const demo = startDemoCall({
      vpa: body.vpa,
      amount: Number(body.amount),
    });
    return NextResponse.json({ callId: demo.id, mode: "demo" });
  } catch (err) {
    console.error("[/api/call/start] error:", err);
    const fallback = startDemoCall({
      vpa: body.vpa,
      amount: Number(body.amount),
    });
    return NextResponse.json({
      callId: fallback.id,
      mode: "demo",
      warning: "Live call failed, using simulated call.",
    });
  }
}
