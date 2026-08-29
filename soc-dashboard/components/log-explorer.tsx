"use client";

import { useMemo, useState } from "react";
import { Eyebrow, EmptyState, Panel } from "@/components/ui";
import { formatClock } from "@/lib/format";
import { EVENT_SOURCES, type IngestEvent } from "@/lib/types";

export function LogExplorer({ events }: { events: IngestEvent[] }): React.ReactElement {
  const [q, setQ] = useState("");
  const [source, setSource] = useState("all");

  const filtered = useMemo(() => {
    const query = q.toLowerCase();
    return events.filter((e) => {
      if (source !== "all" && e.source !== source) return false;
      if (!query) return true;
      return `${e.message} ${e.host} ${e.src_ip ?? ""} ${e.command_line ?? ""} ${e.event_id ?? ""}`
        .toLowerCase()
        .includes(query);
    });
  }, [events, q, source]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search message, host, IP, command line…"
          className="min-w-[220px] flex-1 rounded-sm border border-line bg-raised px-3 py-2 font-mono text-xs text-ink outline-none focus:border-accent"
        />
        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="rounded-sm border border-line bg-raised px-2 py-2 font-mono text-xs text-ink"
        >
          <option value="all">all sources</option>
          {EVENT_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <Panel padded={false}>
        {filtered.length === 0 ? (
          <EmptyState title="No events" body="Nothing matches this query." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-line font-mono text-[11px] uppercase tracking-wider text-mute">
                <tr>
                  <th className="px-3 py-2 font-medium">Time</th>
                  <th className="px-3 py-2 font-medium">Source</th>
                  <th className="px-3 py-2 font-medium">Host</th>
                  <th className="px-3 py-2 font-medium">Message</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.id} className="border-b border-line last:border-0">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-mute">
                      {formatClock(e.timestamp)}
                    </td>
                    <td className="px-3 py-2 font-mono text-accent">{e.source}</td>
                    <td className="px-3 py-2 font-mono">{e.host}</td>
                    <td className="px-3 py-2 text-mute">{e.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <p className="font-mono text-[11px] text-mute">
        {filtered.length} of {events.length} events
      </p>
    </div>
  );
}

export function LogsHeading(): React.ReactElement {
  return (
    <div>
      <Eyebrow>Telemetry</Eyebrow>
      <h1 className="mt-1 text-2xl font-medium">Log explorer</h1>
    </div>
  );
}
