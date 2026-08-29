import Link from "next/link";
import { Eyebrow, EmptyState, MitreTag, Panel, SeverityBadge, StatusBadge } from "@/components/ui";
import { relativeTime } from "@/lib/format";
import { getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function IncidentsPage(): React.ReactElement {
  const incidents = getSnapshot().incidents;

  return (
    <div className="space-y-4">
      <div>
        <Eyebrow>Case management</Eyebrow>
        <h1 className="mt-1 text-2xl font-medium">Incidents</h1>
        <p className="mt-1 text-sm text-mute">
          Correlated from alerts (brute force, password spray, brute-then-valid, kill chain).
        </p>
      </div>
      <Panel padded={false}>
        {incidents.length === 0 ? (
          <EmptyState title="No incidents" body="Correlation has not opened any tickets yet." />
        ) : (
          <ul>
            {incidents.map((inc) => (
              <li key={inc.id} className="border-b border-line last:border-0">
                <Link href={`/incidents/${inc.id}`} className="block px-4 py-3 hover:bg-raised">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={inc.severity} />
                    <p className="text-sm">{inc.title}</p>
                    <StatusBadge status={inc.status} />
                  </div>
                  <p className="mt-1 text-xs text-mute">{inc.summary}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {inc.mitre.map((m) => (
                      <MitreTag key={m.id} id={m.id} />
                    ))}
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-mute">
                    {inc.hosts.join(", ")} · {inc.alert_ids.length} alerts · {relativeTime(inc.updated_at)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
