import Link from "next/link";
import { notFound } from "next/navigation";
import { IncidentActions } from "@/components/incident-actions";
import { Eyebrow, MitreTag, Panel, SeverityBadge, StatusBadge } from "@/components/ui";
import { formatClock } from "@/lib/format";
import { getAlert, getIncident } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function IncidentDetailPage({
  params,
}: {
  params: { id: string };
}): React.ReactElement {
  const incident = getIncident(params.id);
  if (!incident) notFound();

  return (
    <div className="space-y-4">
      <Link href="/incidents" className="font-mono text-[11px] uppercase tracking-wider text-mute">
        ← Incidents
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <SeverityBadge severity={incident.severity} />
        <h1 className="text-2xl font-medium">{incident.title}</h1>
        <StatusBadge status={incident.status} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-sm text-mute">{incident.summary}</p>
        <IncidentActions id={incident.id} status={incident.status} />
      </div>
      <div className="flex flex-wrap gap-2">
        {incident.mitre.map((m) => (
          <a
            key={m.id}
            href={`https://attack.mitre.org/techniques/${m.id.replace(".", "/")}/`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2"
          >
            <MitreTag id={m.id} />
            <span className="text-xs text-mute">{m.name}</span>
          </a>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Panel>
          <Eyebrow>Hosts</Eyebrow>
          <p className="mt-2 font-mono text-sm">{incident.hosts.join(", ") || "—"}</p>
        </Panel>
        <Panel>
          <Eyebrow>Source IPs</Eyebrow>
          <p className="mt-2 font-mono text-sm">{incident.src_ips.join(", ") || "—"}</p>
        </Panel>
        <Panel>
          <Eyebrow>Opened</Eyebrow>
          <p className="mt-2 font-mono text-sm">{formatClock(incident.created_at)}</p>
        </Panel>
      </div>

      <Panel>
        <Eyebrow>Investigation timeline</Eyebrow>
        <ol className="relative mt-4 border-l border-line pl-6">
          {incident.timeline.map((entry) => (
            <li key={entry.id} className="mb-5">
              <span className="absolute -left-[5px] mt-1.5 h-2 w-2 rounded-full bg-accent" />
              <p className="font-mono text-[11px] text-mute">{formatClock(entry.at)}</p>
              <p className="text-sm">{entry.title}</p>
              <p className="text-xs text-mute">{entry.detail}</p>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel padded={false}>
        <div className="border-b border-line px-4 py-3">
          <Eyebrow>Linked alerts</Eyebrow>
        </div>
        <ul>
          {incident.alert_ids.map((id) => {
            const alert = getAlert(id);
            if (!alert) return null;
            return (
              <li key={id} className="border-b border-line last:border-0">
                <Link href={`/alerts/${id}`} className="flex items-center justify-between px-4 py-2 hover:bg-raised">
                  <span className="text-sm">{alert.rule_name}</span>
                  <span className="font-mono text-[11px] text-mute">{formatClock(alert.timestamp)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
