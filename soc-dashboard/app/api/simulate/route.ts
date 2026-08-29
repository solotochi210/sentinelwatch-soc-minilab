import { NextResponse } from "next/server";
import { replayDemo, resetDemo, getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Demo-mode only. Does not touch the live ingest parser.
 * POST { "action": "replay" | "reset" }
 */
export async function POST(request: Request): Promise<NextResponse> {
  let action = "replay";
  try {
    const body: unknown = await request.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "action" in body &&
      typeof (body as { action: unknown }).action === "string"
    ) {
      action = (body as { action: string }).action;
    }
  } catch {
    action = "replay";
  }

  if (action === "reset") {
    resetDemo();
  } else {
    replayDemo();
  }

  const snap = getSnapshot();
  return NextResponse.json({
    ok: true,
    action,
    counts: {
      events: snap.events.length,
      alerts: snap.alerts.length,
      incidents: snap.incidents.length,
    },
  });
}
