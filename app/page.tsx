import Link from "next/link";
import { AlertAreaChart, SeverityBars } from "@/components/charts";
import { Eyebrow, Kpi, MitreTag, Panel, SeverityBadge, StatusBadge } from "@/components/ui";
import { getSnapshot } from "@/lib/store";
import { RULE_LIBRARY } from "@/lib/pipeline";
import { relativeTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default function OverviewPage(): React.ReactElement {
  const snap = getSnapshot();
  const openIncidents = snap.incidents.filter(
    (i) => i.status === "open" || i.status === "investigating",
  );
  const crit = snap.alerts.filter((a) => a.severity === "critical").length;
  const techniques = new Set(snap.alerts.flatMap((a) => a.mitre.map((m) => m.id)));
  const libraryTech = new Set(RULE_LIBRARY.flatMap((r) => r.mitre.map((m) => m.id)));

  const now = Date.now();
  const hour = 60 * 60_000;
  const series = Array.from({ length: 12 }, (_, i) => {
    const start = now - (12 - i) * hour;
    const count = snap.alerts.filter((a) => {
      const t = Date.parse(a.timestamp);
      return t >= start && t < start + hour;
    }).length;
    return { hour: new Date(start).toISOString(), count };
  });

  const sevRows = (
    ["critical", "high", "medium", "low", "info"] as const
  ).map((name) => ({
    name,
    count: snap.alerts.filter((a) => a.severity === name).length,
  }));

  return (
    <div className="space-y-5">
      <div>
        <Eyebrow>Operations overview</Eyebrow>
        <h1 className="mt-1 text-2xl font-medium">Detection console</h1>
        <p className="mt-1 max-w-2xl text-sm text-mute">
          End-to-end chain: lab telemetry (or the built-in simulator) → ingest →
          MITRE-mapped rules → correlated incidents. Demo data is seeded automatically
          so this page is useful with no SIEM attached.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Open incidents" value={openIncidents.length} tone="warn" hint="open + investigating" />
        <Kpi label="Alerts" value={snap.alerts.length} tone="accent" hint="in-memory store" />
        <Kpi label="Critical" value={crit} tone={crit > 0 ? "crit" : "nominal"} />
        <Kpi
          label="ATT&CK coverage"
          value={`${techniques.size}/${libraryTech.size}`}
          hint="techniques fired vs library"
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel>
          <Eyebrow>Alerts · last 12h</Eyebrow>
          <div className="mt-3">
            <AlertAreaChart data={series} />
          </div>
        </Panel>
        <Panel>
          <Eyebrow>Severity mix</Eyebrow>
          <div className="mt-3">
            <SeverityBars data={sevRows} />
          </div>
        </Panel>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel padded={false}>
          <div className="border-b border-line px-4 py-3">
            <Eyebrow>Recent alerts</Eyebrow>
          </div>
          <ul>
            {snap.alerts.slice(0, 8).map((a) => (
              <li key={a.id} className="border-b border-line last:border-0">
                <Link href={`/alerts/${a.id}`} className="flex items-start gap-3 px-4 py-3 hover:bg-raised">
                  <SeverityBadge severity={a.severity} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{a.rule_name}</p>
                    <p className="truncate font-mono text-[11px] text-mute">
                      {a.host} · {relativeTime(a.timestamp)}
                    </p>
                  </div>
                  <div className="hidden gap-1 sm:flex">
                    {a.mitre.slice(0, 2).map((m) => (
                      <MitreTag key={m.id} id={m.id} />
                    ))}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel padded={false}>
          <div className="border-b border-line px-4 py-3">
            <Eyebrow>Incidents</Eyebrow>
          </div>
          <ul>
            {snap.incidents.slice(0, 8).map((inc) => (
              <li key={inc.id} className="border-b border-line last:border-0">
                <Link href={`/incidents/${inc.id}`} className="block px-4 py-3 hover:bg-raised">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm">{inc.title}</p>
                    <StatusBadge status={inc.status} />
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-mute">
                    {inc.hosts.join(", ")} · {inc.alert_ids.length} alerts · {relativeTime(inc.updated_at)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
