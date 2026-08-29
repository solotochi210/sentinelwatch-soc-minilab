import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(): NextResponse {
  const snap = getSnapshot();
  return NextResponse.json({
    ok: true,
    service: "sentinelwatch",
    mode: snap.mode,
    demo_mode_env: snap.demoModeEnv,
    counts: {
      events: snap.events.length,
      alerts: snap.alerts.length,
      incidents: snap.incidents.length,
      live_ingest: snap.liveIngestCount,
    },
  });
}
