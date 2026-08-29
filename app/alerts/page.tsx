import Link from "next/link";
import { Eyebrow, EmptyState, MitreTag, Panel, SeverityBadge } from "@/components/ui";
import { relativeTime } from "@/lib/format";
import { getSnapshot } from "@/lib/store";
import { SEVERITIES, type Severity } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function AlertsPage({
  searchParams,
}: {
  searchParams: { severity?: string };
}): React.ReactElement {
  const selected = searchParams.severity;
  let alerts = getSnapshot().alerts;
  if (selected && SEVERITIES.includes(selected as Severity)) {
    alerts = alerts.filter((a) => a.severity === selected);
  }

  return (
    <div className="space-y-4">
      <div>
        <Eyebrow>Alert feed</Eyebrow>
        <h1 className="mt-1 text-2xl font-medium">Detections</h1>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/alerts"
          className={`rounded-sm border px-2 py-1 font-mono text-[11px] uppercase ${
            !selected ? "border-accent text-accent" : "border-line text-mute"
          }`}
        >
          all
        </Link>
        {SEVERITIES.map((s) => (
          <Link
            key={s}
            href={`/alerts?severity=${s}`}
            className={`rounded-sm border px-2 py-1 font-mono text-[11px] uppercase ${
              selected === s ? "border-accent text-accent" : "border-line text-mute"
            }`}
          >
            {s}
          </Link>
        ))}
      </div>
      <Panel padded={false}>
        {alerts.length === 0 ? (
          <EmptyState title="No alerts" body="No detections match this filter." />
        ) : (
          <ul>
            {alerts.map((a) => (
              <li key={a.id} className="border-b border-line last:border-0">
                <Link href={`/alerts/${a.id}`} className="flex items-start gap-3 px-4 py-3 hover:bg-raised">
                  <SeverityBadge severity={a.severity} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{a.rule_name}</p>
                    <p className="mt-0.5 truncate text-xs text-mute">{a.message}</p>
                    <p className="mt-1 font-mono text-[11px] text-mute">
                      {a.host}
                      {a.src_ip ? ` · ${a.src_ip}` : ""} · {a.source} · {relativeTime(a.timestamp)}
                    </p>
                  </div>
                  <div className="hidden flex-col items-end gap-1 sm:flex">
                    {a.mitre.map((m) => (
                      <MitreTag key={m.id} id={m.id} />
                    ))}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
