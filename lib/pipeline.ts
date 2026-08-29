import { randomUUID } from "crypto";
import { maxSeverity, unique } from "./format";
import type {
  Alert,
  EventSource,
  Incident,
  IngestEvent,
  MitreRef,
  SerializedRule,
  Severity,
  TimelineEntry,
} from "./types";

/**
 * MITRE ATT&CK references used below are real technique IDs from
 * https://attack.mitre.org/ — do not invent IDs.
 */
export const MITRE = {
  t1110_001: {
    id: "T1110.001",
    name: "Brute Force: Password Guessing",
    tactic: "Credential Access",
  },
  t1110_003: {
    id: "T1110.003",
    name: "Brute Force: Password Spraying",
    tactic: "Credential Access",
  },
  t1059_001: {
    id: "T1059.001",
    name: "Command and Scripting Interpreter: PowerShell",
    tactic: "Execution",
  },
  t1027: {
    id: "T1027",
    name: "Obfuscated Files or Information",
    tactic: "Defense Evasion",
  },
  t1003_001: {
    id: "T1003.001",
    name: "OS Credential Dumping: LSASS Memory",
    tactic: "Credential Access",
  },
  t1071_001: {
    id: "T1071.001",
    name: "Application Layer Protocol: Web Protocols",
    tactic: "Command and Control",
  },
  t1046: {
    id: "T1046",
    name: "Network Service Discovery",
    tactic: "Discovery",
  },
  t1053_005: {
    id: "T1053.005",
    name: "Scheduled Task/Job: Scheduled Task",
    tactic: "Persistence",
  },
  t1547_001: {
    id: "T1547.001",
    name: "Boot or Logon Autostart Execution: Registry Run Keys / Startup Folder",
    tactic: "Persistence",
  },
  t1562_001: {
    id: "T1562.001",
    name: "Impair Defenses: Disable or Modify Tools",
    tactic: "Defense Evasion",
  },
  t1021_002: {
    id: "T1021.002",
    name: "Remote Services: SMB/Windows Admin Shares",
    tactic: "Lateral Movement",
  },
  t1571: {
    id: "T1571",
    name: "Non-Standard Port",
    tactic: "Command and Control",
  },
  t1078: {
    id: "T1078",
    name: "Valid Accounts",
    tactic: "Initial Access",
  },
  t1021_004: {
    id: "T1021.004",
    name: "Remote Services: SSH",
    tactic: "Lateral Movement",
  },
} as const satisfies Record<string, MitreRef>;

export interface DetectionRule {
  id: string;
  name: string;
  description: string;
  severity: Severity;
  mitre: MitreRef[];
  sourceHint: EventSource[];
  logic: string;
  match: (event: IngestEvent) => boolean;
}

const hay = (event: IngestEvent): string =>
  [
    event.message,
    event.command_line ?? "",
    event.process ?? "",
    event.event_id ?? "",
    JSON.stringify(event.fields ?? {}),
  ]
    .join(" ")
    .toLowerCase();

export const RULE_LIBRARY: DetectionRule[] = [
  {
    id: "ssh_auth_failure",
    name: "SSH authentication failure",
    description:
      "Single SSH password/public-key failure. Parent signal for brute-force correlation.",
    severity: "low",
    mitre: [MITRE.t1110_001, MITRE.t1021_004],
    sourceHint: ["authlog", "wazuh", "simulator"],
    logic:
      "message matches sshd Failed password / Invalid user / PAM authentication failure",
    match: (e) =>
      /sshd/.test(hay(e)) &&
      /failed password|invalid user|authentication failure|failed keyboard/.test(
        hay(e),
      ),
  },
  {
    id: "win_logon_failure",
    name: "Windows logon failure (4625)",
    description: "Windows Security Event 4625 — account failed to log on.",
    severity: "low",
    mitre: [MITRE.t1110_001],
    sourceHint: ["windows-eventlog", "wazuh", "simulator"],
    logic: "Event ID 4625 or 'an account failed to log on'",
    match: (e) =>
      /eventid[=:]?\s*4625/.test(hay(e)) ||
      /an account failed to log on/.test(hay(e)),
  },
  {
    id: "ssh_success",
    name: "SSH accepted logon",
    description:
      "Successful SSH authentication. High-value when it follows guessing from the same source.",
    severity: "info",
    mitre: [MITRE.t1078, MITRE.t1021_004],
    sourceHint: ["authlog", "wazuh", "simulator"],
    logic: "sshd Accepted password or Accepted publickey",
    match: (e) => /sshd/.test(hay(e)) && /accepted (password|publickey)/.test(hay(e)),
  },
  {
    id: "powershell_encoded",
    name: "Encoded PowerShell command",
    description:
      "PowerShell launched with -EncodedCommand / -enc or FromBase64String (Sysmon EID 1).",
    severity: "high",
    mitre: [MITRE.t1059_001, MITRE.t1027],
    sourceHint: ["sysmon", "wazuh", "simulator"],
    logic:
      "process is powershell/pwsh AND command line contains -enc(odedcommand) or FromBase64String",
    match: (e) =>
      /powershell|pwsh/.test(hay(e)) &&
      /(-enc(odedcommand)?|frombase64string)/.test(hay(e)),
  },
  {
    id: "lsass_access",
    name: "LSASS process access",
    description:
      "Sysmon Event 10 targeting lsass.exe — common precursor to credential dumping. Detection only; this project never dumps credentials.",
    severity: "critical",
    mitre: [MITRE.t1003_001],
    sourceHint: ["sysmon", "wazuh", "simulator"],
    logic: "lsass.exe AND (ProcessAccess or Sysmon event 10 or GrantedAccess)",
    match: (e) =>
      /lsass\.exe/.test(hay(e)) &&
      /(processaccess|grantedaccess|eventid[=:]?\s*10\b|sysmon eid 10)/.test(
        hay(e),
      ),
  },
  {
    id: "c2_http_beacon",
    name: "Periodic HTTP(S) beaconing",
    description:
      "Regular check-ins over web protocols to a small set of destinations (lab C2 simulator).",
    severity: "high",
    mitre: [MITRE.t1071_001],
    sourceHint: ["zeek", "suricata", "simulator"],
    logic:
      "beacon / checkin_interval / uri=/cdn/update / periodic http in message or fields",
    match: (e) =>
      /(beacon|checkin_interval|periodic http|uri=\/cdn\/update)/.test(hay(e)),
  },
  {
    id: "network_scan",
    name: "Internal port scan",
    description: "Rapid SYN/connect scan across multiple service ports.",
    severity: "medium",
    mitre: [MITRE.t1046],
    sourceHint: ["suricata", "zeek", "simulator"],
    logic: "SYN scan / port scan / multiple syn to distinct ports",
    match: (e) =>
      /(syn scan|port scan|nmap |multiple syn|service discovery scan)/.test(
        hay(e),
      ),
  },
  {
    id: "registry_run_key",
    name: "Registry Run-key persistence",
    description:
      "Sysmon registry event writing HKCU/HKLM CurrentVersion\\Run.",
    severity: "high",
    mitre: [MITRE.t1547_001],
    sourceHint: ["sysmon", "wazuh", "simulator"],
    logic: "CurrentVersion\\Run in registry path or message",
    match: (e) => /currentversion\\run|currentversion\\\\run/.test(hay(e)),
  },
  {
    id: "scheduled_task",
    name: "Scheduled task created",
    description: "schtasks / Task Scheduler registration used for persistence.",
    severity: "medium",
    mitre: [MITRE.t1053_005],
    sourceHint: ["sysmon", "windows-eventlog", "simulator"],
    logic: "schtasks /create, Event ID 4698, or 'scheduled task'",
    match: (e) =>
      /schtasks/.test(hay(e)) ||
      /eventid[=:]?\s*4698/.test(hay(e)) ||
      /scheduled task (created|registered)/.test(hay(e)),
  },
  {
    id: "defender_tamper",
    name: "Microsoft Defender tampering",
    description:
      "Command or event indicating real-time monitoring was disabled. Log-pattern detection only.",
    severity: "critical",
    mitre: [MITRE.t1562_001],
    sourceHint: ["sysmon", "windows-eventlog", "simulator"],
    logic: "DisableRealtimeMonitoring or WinDefend service stop",
    match: (e) =>
      /disablerealtimemonitoring|tamper protection.*off|stop-service.*windefend/.test(
        hay(e),
      ),
  },
  {
    id: "smb_admin_share",
    name: "Admin share access",
    description: "SMB connection toward ADMIN$ or C$ (lateral movement pattern).",
    severity: "medium",
    mitre: [MITRE.t1021_002],
    sourceHint: ["windows-eventlog", "zeek", "simulator"],
    logic: "ADMIN$ or C$ share access / IPC$ with admin tree",
    match: (e) =>
      /(admin\$|c\$ share|tree connect.*admin)/.test(hay(e)),
  },
  {
    id: "c2_nonstandard_port",
    name: "HTTP(S) on a non-standard port",
    description:
      "Web-looking C2 on ports commonly used to bypass egress filters in labs (4444/8443/1337).",
    severity: "medium",
    mitre: [MITRE.t1571, MITRE.t1071_001],
    sourceHint: ["suricata", "zeek", "sysmon", "simulator"],
    logic: "dst_port in {4444, 8443, 1337} combined with http/c2/beacon wording",
    match: (e) => {
      const port = e.dst_port;
      const unusual = port === 4444 || port === 8443 || port === 1337;
      const text = /http|beacon|c2|cdn\/update/.test(hay(e));
      return unusual && text;
    },
  },
];

export function serializeRule(rule: DetectionRule): SerializedRule {
  return {
    id: rule.id,
    name: rule.name,
    description: rule.description,
    severity: rule.severity,
    mitre: rule.mitre,
    sourceHint: rule.sourceHint,
    logic: rule.logic,
  };
}

export function getRuleById(id: string): DetectionRule | undefined {
  return RULE_LIBRARY.find((r) => r.id === id);
}

function makeId(prefix: string): string {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

function makeAlert(event: IngestEvent, rule: DetectionRule): Alert {
  return {
    id: makeId("alrt"),
    event_id: event.id,
    rule_id: rule.id,
    rule_name: rule.name,
    severity: rule.severity,
    mitre: rule.mitre,
    host: event.host,
    src_ip: event.src_ip,
    timestamp: event.timestamp,
    message: event.message,
    source: event.source,
  };
}

function mergeMitre(existing: MitreRef[], incoming: MitreRef[]): MitreRef[] {
  const map = new Map(existing.map((m) => [m.id, m]));
  for (const m of incoming) map.set(m.id, m);
  return Array.from(map.values());
}

function pushTimeline(incident: Incident, entry: Omit<TimelineEntry, "id">): void {
  incident.timeline.push({ id: makeId("tl"), ...entry });
  incident.timeline.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  incident.updated_at = entry.at;
}

function attachAlert(incident: Incident, alert: Alert): void {
  if (incident.alert_ids.includes(alert.id)) return;
  incident.alert_ids.push(alert.id);
  incident.hosts = unique([...incident.hosts, alert.host]);
  if (alert.src_ip) incident.src_ips = unique([...incident.src_ips, alert.src_ip]);
  incident.mitre = mergeMitre(incident.mitre, alert.mitre);
  incident.severity = maxSeverity(incident.severity, alert.severity);
  pushTimeline(incident, {
    at: alert.timestamp,
    kind: "alert",
    title: alert.rule_name,
    detail: `${alert.severity.toUpperCase()} · ${alert.host} · ${alert.mitre.map((m) => m.id).join(", ")}`,
  });
}

function findOpenIncident(
  incidents: Incident[],
  predicate: (inc: Incident) => boolean,
): Incident | undefined {
  return incidents.find(
    (inc) => inc.status !== "resolved" && inc.status !== "contained" && predicate(inc),
  );
}

function createIncident(partial: {
  title: string;
  severity: Severity;
  summary: string;
  at: string;
}): Incident {
  return {
    id: makeId("inc"),
    title: partial.title,
    severity: partial.severity,
    status: "open",
    mitre: [],
    hosts: [],
    src_ips: [],
    created_at: partial.at,
    updated_at: partial.at,
    alert_ids: [],
    summary: partial.summary,
    timeline: [
      {
        id: makeId("tl"),
        at: partial.at,
        kind: "note",
        title: "Incident opened",
        detail: partial.summary,
      },
    ],
  };
}

const FIVE_MIN = 5 * 60_000;
const TEN_MIN = 10 * 60_000;
const FORTY_MIN = 40 * 60_000;

function within(a: string, b: string, windowMs: number): boolean {
  return Math.abs(Date.parse(a) - Date.parse(b)) <= windowMs;
}

/**
 * Correlation runs after per-event rules. It opens or updates incidents so
 * a recruiter can see the kill chain, not just a flat alert list.
 */
export function correlate(alerts: Alert[], incidents: Incident[], allAlerts: Alert[]): Incident[] {
  const sshFails = allAlerts.filter((a) => a.rule_id === "ssh_auth_failure");
  const bySrc = new Map<string, Alert[]>();
  for (const a of sshFails) {
    if (!a.src_ip) continue;
    const list = bySrc.get(a.src_ip) ?? [];
    list.push(a);
    bySrc.set(a.src_ip, list);
  }

  for (const [src, list] of Array.from(bySrc.entries())) {
    list.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
    for (let i = 0; i < list.length; i++) {
      const window = list.filter(
        (a) =>
          Date.parse(a.timestamp) >= Date.parse(list[i].timestamp) &&
          Date.parse(a.timestamp) <= Date.parse(list[i].timestamp) + FIVE_MIN,
      );
      if (window.length < 5) continue;
      const hosts = unique(window.map((a) => a.host));
      let incident = findOpenIncident(
        incidents,
        (inc) => inc.src_ips.includes(src) && inc.title.includes("SSH brute"),
      );
      if (!incident) {
        incident = createIncident({
          title: `SSH brute force from ${src}`,
          severity: "high",
          at: window[window.length - 1].timestamp,
          summary: `${window.length}+ SSH authentication failures from ${src} against ${hosts.join(", ")} within 5 minutes. MITRE T1110.001 (Password Guessing).`,
        });
        incident.mitre = [MITRE.t1110_001, MITRE.t1021_004];
        incidents.unshift(incident);
      }
      for (const a of window) attachAlert(incident, a);
      break;
    }
  }

  const winFails = allAlerts.filter((a) => a.rule_id === "win_logon_failure");
  const sprayBySrc = new Map<string, Alert[]>();
  for (const a of winFails) {
    if (!a.src_ip) continue;
    const list = sprayBySrc.get(a.src_ip) ?? [];
    list.push(a);
    sprayBySrc.set(a.src_ip, list);
  }
  for (const [src, list] of Array.from(sprayBySrc.entries())) {
    const recent = list.filter((a) =>
      list.some((b) => within(a.timestamp, b.timestamp, TEN_MIN)),
    );
    const users = unique(
      recent
        .map((a) => {
          const m = /account name:\s*([^\s,]+)/i.exec(a.message);
          return m?.[1];
        })
        .filter((u): u is string => Boolean(u)),
    );
    if (users.length < 4) continue;
    let incident = findOpenIncident(
      incidents,
      (inc) => inc.src_ips.includes(src) && inc.title.includes("password spray"),
    );
    if (!incident) {
      incident = createIncident({
        title: `Windows password spray from ${src}`,
        severity: "high",
        at: recent[recent.length - 1]?.timestamp ?? new Date().toISOString(),
        summary: `${users.length} distinct accounts failed logon from ${src} in a 10-minute window. MITRE T1110.003 (Password Spraying).`,
      });
      incident.mitre = [MITRE.t1110_003];
      incidents.unshift(incident);
    }
    for (const a of recent) attachAlert(incident, a);
  }

  for (const success of allAlerts.filter((a) => a.rule_id === "ssh_success")) {
    if (!success.src_ip) continue;
    const priorFails = sshFails.filter(
      (f) =>
        f.src_ip === success.src_ip &&
        f.host === success.host &&
        Date.parse(f.timestamp) < Date.parse(success.timestamp) &&
        Date.parse(success.timestamp) - Date.parse(f.timestamp) <= TEN_MIN,
    );
    if (priorFails.length < 3) continue;
    let incident = findOpenIncident(
      incidents,
      (inc) =>
        inc.src_ips.includes(success.src_ip ?? "") &&
        inc.hosts.includes(success.host) &&
        (inc.title.includes("SSH brute") || inc.title.includes("valid account")),
    );
    if (!incident) {
      incident = createIncident({
        title: `Valid SSH account after guessing on ${success.host}`,
        severity: "critical",
        at: success.timestamp,
        summary: `SSH logon succeeded from ${success.src_ip} on ${success.host} after ${priorFails.length} failures. MITRE T1078 (Valid Accounts) following T1110.001.`,
      });
      incident.mitre = [MITRE.t1078, MITRE.t1110_001, MITRE.t1021_004];
      incidents.unshift(incident);
    }
    for (const a of [...priorFails, success]) attachAlert(incident, a);
  }

  const hosts = unique(allAlerts.map((a) => a.host));
  for (const host of hosts) {
    const hostAlerts = allAlerts.filter((a) => a.host === host);
    const latest = hostAlerts.reduce(
      (acc, a) => (Date.parse(a.timestamp) > Date.parse(acc) ? a.timestamp : acc),
      hostAlerts[0]?.timestamp ?? new Date().toISOString(),
    );
    const window = hostAlerts.filter(
      (a) => Date.parse(latest) - Date.parse(a.timestamp) <= FORTY_MIN,
    );
    const tactics = unique(window.flatMap((a) => a.mitre.map((m) => m.tactic)));
    const tech = unique(window.flatMap((a) => a.mitre.map((m) => m.id)));
    if (tactics.length < 3) continue;
    let incident = findOpenIncident(
      incidents,
      (inc) => inc.hosts.includes(host) && inc.title.includes("kill chain"),
    );
    if (!incident) {
      incident = createIncident({
        title: `Multi-stage kill chain on ${host}`,
        severity: "critical",
        at: latest,
        summary: `${tech.length} ATT&CK techniques across ${tactics.join(", ")} observed on ${host} inside 40 minutes.`,
      });
      incidents.unshift(incident);
    }
    for (const a of window) attachAlert(incident, a);
  }

  void alerts;
  return incidents;
}

export interface ProcessResult {
  events: IngestEvent[];
  alerts: Alert[];
  incidentsTouched: Incident[];
}

export interface MutableStore {
  events: IngestEvent[];
  alerts: Alert[];
  incidents: Incident[];
}

export function processEvents(
  incoming: IngestEvent[],
  store: MutableStore,
): ProcessResult {
  const createdAlerts: Alert[] = [];

  for (const event of incoming) {
    store.events.unshift(event);
    for (const rule of RULE_LIBRARY) {
      if (!rule.match(event)) continue;
      const alert = makeAlert(event, rule);
      store.alerts.unshift(alert);
      createdAlerts.push(alert);
    }
  }

  const before = new Set(store.incidents.map((i) => i.id));
  correlate(createdAlerts, store.incidents, store.alerts);
  const incidentsTouched = store.incidents.filter(
    (i) => !before.has(i.id) || createdAlerts.some((a) => i.alert_ids.includes(a.id)),
  );

  store.events = store.events
    .slice()
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, 2000);
  store.alerts = store.alerts
    .slice()
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, 1000);

  return { events: incoming, alerts: createdAlerts, incidentsTouched };
}

export function assignEventId(
  event: Omit<IngestEvent, "id"> & { id?: string },
): IngestEvent {
  return {
    ...event,
    id: event.id && event.id.length > 0 ? event.id : makeId("evt"),
  };
}
