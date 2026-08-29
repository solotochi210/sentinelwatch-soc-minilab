import Link from "next/link";
import { notFound } from "next/navigation";
import { Eyebrow, MitreTag, Panel, SeverityBadge } from "@/components/ui";
import { formatClock } from "@/lib/format";
import { getRuleById } from "@/lib/pipeline";
import { getAlert, getEvent, getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function AlertDetailPage({
  params,
}: {
  params: { id: string };
}): React.ReactElement {
  const alert = getAlert(params.id);
  if (!alert) notFound();
  const event = getEvent(alert.event_id);
  const rule = getRuleById(alert.rule_id);
  const related = getSnapshot().incidents.filter((i) => i.alert_ids.includes(alert.id));

  return (
    <div className="space-y-4">
      <Link href="/alerts" className="font-mono text-[11px] uppercase tracking-wider text-mute">
        ← Alert feed
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <SeverityBadge severity={alert.severity} />
        <h1 className="text-2xl font-medium">{alert.rule_name}</h1>
      </div>
      <p className="font-mono text-xs text-mute">{formatClock(alert.timestamp)}</p>

      <div className="flex flex-wrap gap-2">
        {alert.mitre.map((m) => (
          <a
            key={m.id}
            href={`https://attack.mitre.org/techniques/${m.id.replace(".", "/")}/`}
            className="inline-flex items-center gap-2"
            target="_blank"
            rel="noreferrer"
          >
            <MitreTag id={m.id} />
            <span className="text-xs text-mute">
              {m.name} · {m.tactic}
            </span>
          </a>
        ))}
      </div>

      <Panel>
        <Eyebrow>Message</Eyebrow>
        <p className="mt-2 font-mono text-sm leading-relaxed">{alert.message}</p>
      </Panel>

      <div className="grid gap-3 md:grid-cols-2">
        <Panel>
          <Eyebrow>Context</Eyebrow>
          <dl className="mt-3 space-y-2 font-mono text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Host</dt>
              <dd>{alert.host}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Source</dt>
              <dd>{alert.source}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Src IP</dt>
              <dd>{alert.src_ip ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Rule</dt>
              <dd>{alert.rule_id}</dd>
            </div>
          </dl>
        </Panel>
        <Panel>
          <Eyebrow>Detection logic</Eyebrow>
          <p className="mt-3 text-sm text-mute">{rule?.logic ?? "Unknown rule"}</p>
          <p className="mt-2 text-sm text-mute">{rule?.description}</p>
        </Panel>
      </div>

      {event ? (
        <Panel>
          <Eyebrow>Raw event {event.id}</Eyebrow>
          <pre className="mt-3 overflow-x-auto font-mono text-[11px] text-mute">
            {JSON.stringify(event, null, 2)}
          </pre>
        </Panel>
      ) : null}

      {related.length > 0 ? (
        <Panel>
          <Eyebrow>Related incidents</Eyebrow>
          <ul className="mt-3 space-y-2">
            {related.map((inc) => (
              <li key={inc.id}>
                <Link href={`/incidents/${inc.id}`} className="text-sm text-accent">
                  {inc.title}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}
