import { assignEventId } from "./pipeline";
import type { EventSource, IngestEvent } from "./types";

/**
 * Demo-mode campaign only. Real lab events never pass through this module —
 * they enter via POST /api/ingest.
 *
 * Lab placeholders use 10.10.x.x (RFC1918) and example-style hostnames.
 */

const PS_ENCODED =
  "VwByAGkAdABlAC0ATwB1AHQAcAB1AHQAIAAnAHMAZQBuAHQAaQBuAGUAbAB3AGEAdABjAGgALQBzAGkAbQAnAA==";

function at(now: number, minutesAgo: number): string {
  return new Date(now - minutesAgo * 60_000).toISOString();
}

function evt(
  now: number,
  minutesAgo: number,
  partial: Omit<IngestEvent, "id" | "timestamp"> & { id: string },
): IngestEvent {
  return assignEventId({
    ...partial,
    timestamp: at(now, minutesAgo),
  });
}

const SIM: EventSource = "simulator";

export function buildDemoCampaign(
  now = Date.now(),
  tag: "seed" | "replay" = "seed",
): IngestEvent[] {
  const suffix = tag === "replay" ? `replay-${now.toString(36)}` : "seed";
  const attacker = "10.10.20.88";
  const web = "linux-web-01";
  const ws = "win-ws-04";
  const dc = "win-dc-01";

  const sshFails: IngestEvent[] = [0, 1, 2, 3, 4, 5, 6].map((i) =>
    evt(now, 34 - i * 0.4, {
      id: `evt_${suffix}_ssh_${i}`,
      source: SIM,
      host: web,
      event_id: "sshd-failed",
      src_ip: attacker,
      dst_ip: "10.10.10.21",
      dst_port: 22,
      src_user: i % 2 === 0 ? "root" : "admin",
      message: `sshd[204${i}]: Failed password for ${i % 2 === 0 ? "root" : "admin"} from ${attacker} port ${53110 + i} ssh2`,
      fields: { simulation: true, campaign: "sentinelwatch-demo" },
    }),
  );

  const sprayUsers = ["Administrator", "backup", "jdoe", "svc_sql", "helpdesk"];
  const spray: IngestEvent[] = sprayUsers.map((user, i) =>
    evt(now, 26 - i * 0.5, {
      id: `evt_${suffix}_4625_${i}`,
      source: SIM,
      host: dc,
      event_id: "4625",
      src_ip: attacker,
      dst_ip: "10.10.10.10",
      src_user: user,
      message: `An account failed to log on. EventID=4625 Account Name: ${user} Source Network Address: ${attacker} Logon Type: 3 Workstation Name: ATTACK-SIM`,
      fields: { simulation: true, logon_type: 3 },
    }),
  );

  const beacons: IngestEvent[] = [9, 8, 7, 6].map((m, i) =>
    evt(now, m, {
      id: `evt_${suffix}_beacon_${i}`,
      source: "zeek",
      host: ws,
      event_id: "http",
      src_ip: "10.10.10.44",
      dst_ip: "10.10.99.50",
      dst_port: 443,
      message: `zeek_http periodic http beacon src=10.10.10.44 dst=10.10.99.50 uri=/cdn/update checkin_interval_s=60 ja3=lab-placeholder`,
      fields: { simulation: true, uri: "/cdn/update" },
    }),
  );

  const rest: IngestEvent[] = [
    evt(now, 41, {
      id: `evt_${suffix}_scan`,
      source: "suricata",
      host: "sensor-01",
      event_id: "1000002",
      src_ip: attacker,
      dst_ip: "10.10.10.0",
      message:
        "SURICATA SYN scan / service discovery scan from 10.10.20.88 toward 10.10.10.0/24 ports 22,80,443,445,3389 (sentinelwatch-sim)",
      fields: { simulation: true, sid: 1000002 },
    }),
    evt(now, 31.2, {
      id: `evt_${suffix}_ssh_ok`,
      source: SIM,
      host: web,
      event_id: "sshd-accepted",
      src_ip: attacker,
      dst_ip: "10.10.10.21",
      dst_port: 22,
      src_user: "admin",
      message: `sshd[2108]: Accepted password for admin from ${attacker} port 53201 ssh2`,
      fields: { simulation: true },
    }),
    evt(now, 18, {
      id: `evt_${suffix}_ps`,
      source: "sysmon",
      host: ws,
      event_id: "1",
      src_ip: "10.10.10.44",
      process: "powershell.exe",
      command_line: `powershell.exe -NoP -NonI -Enc ${PS_ENCODED}`,
      message: `Sysmon Event 1 ProcessCreate Image=C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe CommandLine=powershell.exe -NoP -NonI -Enc ${PS_ENCODED} (sentinelwatch-sim Write-Output only)`,
      fields: { simulation: true, parent: "explorer.exe" },
    }),
    evt(now, 16, {
      id: `evt_${suffix}_lsass`,
      source: "sysmon",
      host: ws,
      event_id: "10",
      process: "proc-sim.exe",
      message:
        "Sysmon EID 10 ProcessAccess TargetImage=C:\\Windows\\System32\\lsass.exe GrantedAccess=0x1010 Image=C:\\Users\\jdoe\\AppData\\Local\\Temp\\proc-sim.exe (simulation — no credential dump performed)",
      fields: { simulation: true, granted_access: "0x1010" },
    }),
    evt(now, 14, {
      id: `evt_${suffix}_runkey`,
      source: "sysmon",
      host: ws,
      event_id: "13",
      message:
        "Sysmon Event 13 Registry value set HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\Updater = powershell.exe -File C:\\Users\\jdoe\\AppData\\Local\\Temp\\update.ps1 (sentinelwatch-sim)",
      fields: { simulation: true },
    }),
    evt(now, 13, {
      id: `evt_${suffix}_task`,
      source: "windows-eventlog",
      host: ws,
      event_id: "4698",
      message:
        "Scheduled task created EventID=4698 Task Name: \\WinUpdateCheck  schtasks /create /tn WinUpdateCheck (sentinelwatch-sim)",
      fields: { simulation: true },
    }),
    evt(now, 12, {
      id: `evt_${suffix}_defender`,
      source: "sysmon",
      host: ws,
      event_id: "1",
      process: "powershell.exe",
      command_line: "powershell.exe Set-MpPreference -DisableRealtimeMonitoring $true",
      message:
        "ProcessCreate powershell.exe Set-MpPreference -DisableRealtimeMonitoring $true (sentinelwatch-sim — command logged, not executed by this dashboard)",
      fields: { simulation: true },
    }),
    evt(now, 11, {
      id: `evt_${suffix}_smb`,
      source: "windows-eventlog",
      host: dc,
      event_id: "5140",
      src_ip: "10.10.10.44",
      dst_ip: "10.10.10.10",
      message:
        "Network share accessed ADMIN$ from 10.10.10.44 tree connect to \\\\win-dc-01\\ADMIN$ (sentinelwatch-sim)",
      fields: { simulation: true },
    }),
    evt(now, 5, {
      id: `evt_${suffix}_nsport`,
      source: "suricata",
      host: "sensor-01",
      event_id: "1000004",
      src_ip: "10.10.10.44",
      dst_ip: "10.10.99.50",
      dst_port: 4444,
      message:
        "SURICATA http c2 on non-standard port dst_port=4444 uri=/cdn/update (sentinelwatch-sim)",
      fields: { simulation: true },
    }),
    ...beacons,
  ];

  return [...sshFails, ...spray, ...rest].sort(
    (a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp),
  );
}
