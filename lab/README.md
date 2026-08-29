# Lab half — configs & simulation (not deployed from this repo)

These files are applied **on your VMs**. The coding agent never starts Wazuh/Suricata/Zeek.

Placeholder addressing used throughout: `10.10.10.0/24` (assets), `10.10.20.88` (simulated adversary), `10.10.99.50` (simulated C2). Copy `inventory.env.example` to `inventory.env` and edit privately — `inventory.env` is gitignored.

## Layout

| Path | Purpose |
| --- | --- |
| `wazuh/local_rules.xml` | Custom Wazuh rules (IDs 100100+) with MITRE tags |
| `wazuh/ossec.conf.snippet.xml` | Manager snippets to copy |
| `sysmon/sysmon-sentinelwatch.xml` | Focused Sysmon include-list |
| `suricata/sentinelwatch.rules` | Custom SIDs 1000001–1000004 |
| `zeek/local.sentinelwatch.zeek` | Loads official SSH brute-force policy, tightens threshold |
| `attack-sim/` | Generates ingest JSON (and optional POST) |
| `forwarder/wazuh_to_ingest.py` | Maps Wazuh `alerts.json` lines → `/api/ingest` |

## Safety

Attack-sim scripts **do not** open SSH sessions, dump LSASS, or disable Defender. They write log-shaped events. Run them only against inventory you own.
