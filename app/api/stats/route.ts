import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/store";
import { RULE_LIBRARY } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export function GET(): NextResponse {
  const snap = getSnapshot();
  const now = Date.now();
  const hour = 60 * 60_000;
  const buckets = Array.from({ length: 12 }, (_, i) => {
    const start = now - (12 - i) * hour;
    const end = start + hour;
    const count = snap.alerts.filter((a) => {
      const t = Date.parse(a.timestamp);
      return t >= start && t < end;
    }).length;
    return { hour: new Date(start).toISOString(), count };
  });

  const bySeverity = {
    critical: snap.alerts.filter((a) => a.severity === "critical").length,
    high: snap.alerts.filter((a) => a.severity === "high").length,
    medium: snap.alerts.filter((a) => a.severity === "medium").length,
    low: snap.alerts.filter((a) => a.severity === "low").length,
    info: snap.alerts.filter((a) => a.severity === "info").length,
  };

  const techniques = new Set(snap.alerts.flatMap((a) => a.mitre.map((m) => m.id)));
  const libraryTech = new Set(RULE_LIBRARY.flatMap((r) => r.mitre.map((m) => m.id)));

  const openIncidents = snap.incidents.filter(
    (i) => i.status === "open" || i.status === "investigating",
  );

  return NextResponse.json({
    mode: snap.mode,
    totals: {
      events: snap.events.length,
      alerts: snap.alerts.length,
      incidents: snap.incidents.length,
      open_incidents: openIncidents.length,
    },
    bySeverity,
    coverage: {
      techniques_fired: techniques.size,
      techniques_in_library: libraryTech.size,
    },
    series: buckets,
  });
}
