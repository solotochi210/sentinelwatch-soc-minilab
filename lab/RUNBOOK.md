# SentinelWatch lab runbook

Tested conceptually against **Wazuh 4.7+** rule syntax, **Sysmon schema 4.90**, **Suricata 7** threshold keyword, and **Zeek** `policy/protocols/ssh/detect-bruteforcing.zeek`. Always validate on your versions:

- Wazuh: `/var/ossec/bin/wazuh-logtest` (or `wazuh-logtest` on newer packages)
- Sysmon: `Sysmon64.exe -s` and compare `schemaversion`
- Suricata: `suricata -T -S sentinelwatch.rules`
- Zeek: `zeek -N policy/protocols/ssh/detect-bruteforcing`

## 0. Inventory

Copy `inventory.env.example` → `inventory.env`. Keep hosts on RFC1918. Do not commit real IPs if they look like a production network.

Suggested (placeholders):

| Role | Host | Address |
| --- | --- | --- |
| Wazuh manager | wazuh-mgr | 10.10.10.2 |
| Linux web | linux-web-01 | 10.10.10.21 |
| Windows workstation | win-ws-04 | 10.10.10.44 |
| Windows DC / files | win-dc-01 | 10.10.10.10 |
| Network sensor | sensor-01 | 10.10.10.5 |
| Simulated adversary | (script) | 10.10.20.88 |

## 1. Wazuh

1. Install manager on Linux using [current Wazuh docs](https://documentation.wazuh.com/current/installation-guide/index.html) — do not guess package names across versions.
2. Deploy agents to Windows and Linux endpoints.
3. Merge `wazuh/local_rules.xml` into `/var/ossec/etc/rules/local_rules.xml` (or drop the file alongside and include it).
4. Reload: `systemctl reload wazuh-manager` (verify the unit name on your distro).
5. **Verify parent SIDs**: `grep -n "Sysmon - Event 1" /var/ossec/ruleset/rules/*` and update `if_sid` in local rules if your pack uses different IDs than 61603 / 61614.
6. Enable JSON alerts (`<logall_json>yes</logall_json>` is noisy; prefer the default `alerts.json` at `/var/ossec/logs/alerts/alerts.json`).

**Internet exposure:** the Wazuh dashboard (port 443) should stay on the lab LAN or a VPN. Do not port-forward it.

## 2. Sysmon (Windows)

1. Download Sysmon from Microsoft Sysinternals (verify hash).
2. From an elevated prompt: `Sysmon64.exe -accepteula -i sysmon-sentinelwatch.xml`
3. Update later with `Sysmon64.exe -c sysmon-sentinelwatch.xml`
4. Point the Wazuh Windows agent at Event Channel `Microsoft-Windows-Sysmon/Operational` (see Wazuh Windows agent documentation for the exact `<localfile>` block for your version).

This config is an **include-list** (high signal, not a full SwiftOnSecurity clone). Expect gaps; expand locally.

## 3. Suricata + Zeek (sensor)

Run both on `sensor-01` spanning or routing the lab segment.

- Copy `suricata/sentinelwatch.rules` into your `rule-files` list.
- `HOME_NET` should be `10.10.10.0/24` in `suricata.yaml` (see snippet).
- Zeek: `@load` `zeek/local.sentinelwatch.zeek` from `local.zeek`.

**Internet exposure:** neither sensor UI nor eve.json needs to be public. Ship logs to Wazuh via agent or filebeat **inside** the LAN.

## 4. Dashboard ingest (no public IP)

On the Wazuh manager (or your workstation):

```bash
export INGEST_URL=https://YOUR_APP.vercel.app/api/ingest
export INGEST_TOKEN=...   # same as soc-dashboard INGEST_TOKEN
python lab/forwarder/wazuh_to_ingest.py --follow /var/ossec/logs/alerts/alerts.json
```

Only **outbound 443** is required. Cold starts on Vercel wipe the in-memory store; for a durable live feed run `next start` on an always-on machine.

## 5. Attack simulation (events, not exploitation)

From any machine that can reach the dashboard:

```bash
python lab/attack-sim/run_campaign.py --post --ingest-url "$INGEST_URL" --token "$INGEST_TOKEN"
```

Default is JSONL to stdout. `--post` uses the ingest contract. Scripts never connect to port 22 or touch LSASS.

## 6. Analyst loop

1. Confirm alerts on `/alerts` with MITRE tags.
2. Open the correlated incident on `/incidents`.
3. Walk the investigation timeline.
4. Set status investigating → contained → resolved.

## Paid / public infrastructure this runbook does **not** need

- Elastic Cloud / Splunk Cloud
- Public inbound ports for Wazuh, SSH, or Suricata
- A purchased detection-content pack
