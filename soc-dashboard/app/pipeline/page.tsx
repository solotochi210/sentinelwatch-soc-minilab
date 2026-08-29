import { Eyebrow, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function PipelinePage(): React.ReactElement {
  return (
    <div className="space-y-4">
      <div>
        <Eyebrow>Architecture</Eyebrow>
        <h1 className="mt-1 text-2xl font-medium">Detection pipeline</h1>
      </div>
      <Panel>
        <pre className="overflow-x-auto font-mono text-[11px] leading-6 text-mute">{`Windows PCs (Sysmon) ─┐
Linux servers (auth.log)─┼─► Wazuh manager ─► lab/forwarder ─► POST /api/ingest
Network (Suricata/Zeek)─┘                              │
                                                       ▼
                                              lib/parse-ingest.ts
                                                       ▼
                                         lib/pipeline.ts RULE_LIBRARY
                                                       ▼
                                            correlation (incidents)
                                                       ▼
                                      Overview / Alerts / Incidents / Logs

Demo path (no lab required):
  lib/demo.ts ─► processEvents() on first page load
  POST /api/simulate  { action: "replay" | "reset" }`}</pre>
      </Panel>
      <div className="grid gap-3 md:grid-cols-2">
        <Panel>
          <Eyebrow>Demo mode</Eyebrow>
          <p className="mt-2 text-sm text-mute">
            Default. Seeds a realistic campaign (scan → SSH guessing → valid logon →
            PowerShell → LSASS access → C2). Deployed to Vercel with no lab attached.
          </p>
        </Panel>
        <Panel>
          <Eyebrow>Live ingest</Eyebrow>
          <p className="mt-2 text-sm text-mute">
            <code className="text-accent">POST /api/ingest</code> with header{" "}
            <code className="text-accent">x-ingest-token</code>. Same JSON shape the Python
            attack-sim scripts emit. Does not call the demo generator.
          </p>
        </Panel>
        <Panel>
          <Eyebrow>Home-lab networking</Eyebrow>
          <p className="mt-2 text-sm text-mute">
            The dashboard only needs outbound HTTPS from the Wazuh manager (or your
            workstation) to Vercel. You do <span className="text-ink">not</span> need a public
            IP, open inbound ports, or a paid SIEM. Optional: Tailscale for accessing the
            Wazuh UI itself — not required for this console.
          </p>
        </Panel>
        <Panel>
          <Eyebrow>Persistence caveat</Eyebrow>
          <p className="mt-2 text-sm text-mute">
            The store in <code className="text-accent">lib/store.ts</code> is in-memory on
            purpose. On Vercel it resets on cold start. For a durable lab feed, run{" "}
            <code className="text-accent">next start</code> on a always-on box or add KV later.
          </p>
        </Panel>
      </div>
    </div>
  );
}
