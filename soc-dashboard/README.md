# SentinelWatch SOC dashboard

Next.js 14 App Router console for the SOC Mini-Lab. Demo mode is on by default so Vercel works with no SIEM attached.

```
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Data flow

1. **Demo path** — `lib/demo.ts` seeds `lib/store.ts` on first access. `POST /api/simulate` replays or resets. Never used by `/api/ingest`.
2. **Live path** — `POST /api/ingest` with header `x-ingest-token: $INGEST_TOKEN`. Body is one event or `{ "events": [ ... ] }`. Parsed by `lib/parse-ingest.ts`, then `lib/pipeline.ts`.
3. **Detection** — `RULE_LIBRARY` in `lib/pipeline.ts` is the only rule → MITRE → severity map.
4. **Pages** — server components read the in-memory store (`getSnapshot()`). Charts and the log explorer are client components.

## Ingest contract

```json
{
  "timestamp": "2026-08-27T03:00:00.000Z",
  "source": "authlog",
  "host": "linux-web-01",
  "message": "sshd[2041]: Failed password for root from 10.10.20.88 port 53112 ssh2",
  "event_id": "sshd-failed",
  "src_ip": "10.10.20.88",
  "dst_ip": "10.10.10.21",
  "dst_port": 22,
  "src_user": "root"
}
```

`source` must be one of: `sysmon`, `wazuh`, `suricata`, `zeek`, `windows-eventlog`, `authlog`, `simulator`.

## Environment

See `.env.example`. Do not commit a real `INGEST_TOKEN`.

## Verify

- `/` overview KPIs and charts
- `/alerts` severity filters
- `/incidents/[id]` timeline + status dropdown
- `/logs` search
- `/rules` MITRE links
- `/pipeline` architecture notes
