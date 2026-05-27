import { NextRequest, NextResponse } from "next/server";
import { getCallStatus, isVapiConfigured } from "@/lib/vapi";
import { getDemoCallStatus } from "@/lib/demo-calls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const callId = req.nextUrl.searchParams.get("callId");
  if (!callId) {
    return NextResponse.json({ error: "callId is required" }, { status: 400 });
  }

  if (callId.startsWith("demo_")) {
    const status = getDemoCallStatus(callId);
    if (!status) {
      return NextResponse.json({ error: "Call not found" }, { status: 404 });
    }
    return NextResponse.json(status);
  }

  if (!isVapiConfigured()) {
    return NextResponse.json(
      { error: "Vapi is not configured and callId is not a demo id" },
      { status: 400 },
    );
  }

  try {
    const status = await getCallStatus(callId);
    return NextResponse.json(status);
  } catch (err) {
    console.error("[/api/call/status] error:", err);
    return NextResponse.json(
      { error: "Failed to get call status" },
      { status: 500 },
    );
  }
}
