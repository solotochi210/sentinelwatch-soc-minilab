/**
 * SentinelWatch data contracts.
 *
 * Changing IngestEvent or Incident is a breaking change for /api/ingest,
 * the lab forwarder, and attack-sim scripts. Ask before modifying the shape.
 */

export const EVENT_SOURCES = [
  "sysmon",
  "wazuh",
  "suricata",
  "zeek",
  "windows-eventlog",
  "authlog",
  "simulator",
] as const;

export type EventSource = (typeof EVENT_SOURCES)[number];

export const SEVERITIES = ["critical", "high", "medium", "low", "info"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const INCIDENT_STATUSES = [
  "open",
  "investigating",
  "contained",
  "resolved",
] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export interface MitreRef {
  id: string;
  name: string;
  tactic: string;
}

export interface IngestEvent {
  id: string;
  timestamp: string;
  source: EventSource;
  host: string;
  message: string;
  event_id?: string;
  src_ip?: string;
  dst_ip?: string;
  dst_port?: number;
  src_user?: string;
  process?: string;
  command_line?: string;
  fields?: Record<string, string | number | boolean | null>;
}

export interface Alert {
  id: string;
  event_id: string;
  rule_id: string;
  rule_name: string;
  severity: Severity;
  mitre: MitreRef[];
  host: string;
  src_ip?: string;
  timestamp: string;
  message: string;
  source: EventSource;
}

export interface TimelineEntry {
  id: string;
  at: string;
  kind: "event" | "alert" | "note" | "status";
  title: string;
  detail: string;
}

export interface Incident {
  id: string;
  title: string;
  severity: Severity;
  status: IncidentStatus;
  mitre: MitreRef[];
  hosts: string[];
  src_ips: string[];
  created_at: string;
  updated_at: string;
  alert_ids: string[];
  summary: string;
  timeline: TimelineEntry[];
}

/** POST /api/ingest body: a single event or a batch. id is assigned if omitted. */
export type IngestPayload =
  | Omit<IngestEvent, "id"> & { id?: string }
  | { events: Array<Omit<IngestEvent, "id"> & { id?: string }> };

export interface StoreSnapshot {
  mode: "demo" | "hybrid" | "live";
  demoModeEnv: boolean;
  liveIngestCount: number;
  events: IngestEvent[];
  alerts: Alert[];
  incidents: Incident[];
}

export interface SerializedRule {
  id: string;
  name: string;
  description: string;
  severity: Severity;
  mitre: MitreRef[];
  sourceHint: EventSource[];
  logic: string;
}
