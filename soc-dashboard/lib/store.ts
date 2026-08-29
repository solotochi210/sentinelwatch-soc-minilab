import { processEvents } from "./pipeline";
import { buildDemoCampaign } from "./demo";
import type {
  Alert,
  Incident,
  IncidentStatus,
  IngestEvent,
  StoreSnapshot,
} from "./types";

interface MemoryState {
  events: IngestEvent[];
  alerts: Alert[];
  incidents: Incident[];
  seeded: boolean;
  liveIngestCount: number;
}

const globalStore = globalThis as typeof globalThis & {
  __sentinelwatch?: MemoryState;
};

function blank(): MemoryState {
  return {
    events: [],
    alerts: [],
    incidents: [],
    seeded: false,
    liveIngestCount: 0,
  };
}

function state(): MemoryState {
  if (!globalStore.__sentinelwatch) {
    globalStore.__sentinelwatch = blank();
  }
  return globalStore.__sentinelwatch;
}

function demoEnabled(): boolean {
  return process.env.DEMO_MODE !== "false";
}

function ensureSeeded(): void {
  const s = state();
  if (s.seeded || !demoEnabled()) return;
  const campaign = buildDemoCampaign(Date.now());
  processEvents(campaign, s);
  s.seeded = true;
}

export function ingestEvents(
  events: IngestEvent[],
  origin: "live" | "simulator",
): { alerts: number; incidents: number } {
  ensureSeeded();
  const s = state();
  const result = processEvents(events, s);
  if (origin === "live") {
    s.liveIngestCount += events.length;
  }
  return {
    alerts: result.alerts.length,
    incidents: result.incidentsTouched.length,
  };
}

export function replayDemo(): number {
  ensureSeeded();
  const campaign = buildDemoCampaign(Date.now(), "replay");
  const result = ingestEvents(campaign, "simulator");
  return result.alerts;
}

export function resetDemo(): void {
  const s = state();
  globalStore.__sentinelwatch = blank();
  if (demoEnabled()) {
    ensureSeeded();
  }
  void s;
}

export function updateIncidentStatus(
  id: string,
  status: IncidentStatus,
): Incident | undefined {
  ensureSeeded();
  const incident = state().incidents.find((i) => i.id === id);
  if (!incident) return undefined;
  incident.status = status;
  incident.updated_at = new Date().toISOString();
  incident.timeline.push({
    id: `tl_status_${incident.timeline.length + 1}`,
    at: incident.updated_at,
    kind: "status",
    title: `Status → ${status}`,
    detail: `Analyst set incident status to ${status}.`,
  });
  return incident;
}

export function getSnapshot(): StoreSnapshot {
  ensureSeeded();
  const s = state();
  const demoModeEnv = demoEnabled();
  let mode: StoreSnapshot["mode"] = "live";
  if (demoModeEnv && s.liveIngestCount === 0) mode = "demo";
  else if (demoModeEnv && s.liveIngestCount > 0) mode = "hybrid";
  return {
    mode,
    demoModeEnv,
    liveIngestCount: s.liveIngestCount,
    events: s.events,
    alerts: s.alerts,
    incidents: s.incidents,
  };
}

export function getEvent(id: string): IngestEvent | undefined {
  ensureSeeded();
  return state().events.find((e) => e.id === id);
}

export function getAlert(id: string): Alert | undefined {
  ensureSeeded();
  return state().alerts.find((a) => a.id === id);
}

export function getIncident(id: string): Incident | undefined {
  ensureSeeded();
  return state().incidents.find((i) => i.id === id);
}
