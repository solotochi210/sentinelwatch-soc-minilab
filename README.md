# SOC Mini-Lab (SentinelWatch)

Portfolio project: a miniature detection-and-response chain a recruiter can watch run.

```
Windows PCs → Linux servers → Network sensors → SIEM (Wazuh)
        → Detection rules → SOC dashboard → Analyst → IR
```

| Path | What it is | Runs where |
| --- | --- | --- |
| [`soc-dashboard/`](soc-dashboard/) | Next.js console (demo mode + `/api/ingest`) | Vercel or `npm run dev` |
| [`lab/`](lab/) | Config, runbook, attack-sim **event generators** | Your own VMs — not this coding environment |

## Quick start (dashboard only)

```bash
npm install --prefix soc-dashboard
npm run dev
```

Then open `http://localhost:3000`. Use **Replay campaign** in the sidebar to inject another simulated wave.

## What is implemented

- MITRE-mapped rule library and incident correlation (`ssh` brute force, password spray, brute-then-valid, multi-stage kill chain)
- Log explorer, alert feed, incident tickets with investigation timeline
- Authenticated ingest webhook (`x-ingest-token`)
- Lab configs: Wazuh local rules, Sysmon, Suricata, Zeek
- Python attack-sim scripts that emit the **same JSON** `/api/ingest` expects (no live brute-force against hosts)

## Home-lab networking (no public IP required)

The dashboard on Vercel only needs **outbound HTTPS** from the box that forwards alerts (Wazuh manager or your workstation). You do not need to expose Wazuh, SSH, or Suricata to the internet.

Paid / public-IP things this project does **not** require: Elastic Cloud, Splunk Cloud, a static IP, inbound port forwards. Optional Tailscale/WireGuard is only if you want to reach the Wazuh UI remotely.
