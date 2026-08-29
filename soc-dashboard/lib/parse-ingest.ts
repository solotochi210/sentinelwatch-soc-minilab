import { EVENT_SOURCES, type EventSource, type IngestEvent } from "./types";
import { isIsoTimestamp } from "./format";

export interface ParseError {
  error: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function parseOne(raw: unknown): IngestEvent | ParseError {
  if (!isRecord(raw)) return { error: "event must be an object" };

  const source = asString(raw.source);
  if (!source || !EVENT_SOURCES.includes(source as EventSource)) {
    return {
      error: `source must be one of: ${EVENT_SOURCES.join(", ")}`,
    };
  }

  const timestamp = asString(raw.timestamp);
  if (!timestamp || !isIsoTimestamp(timestamp)) {
    return { error: "timestamp must be an ISO-8601 datetime string" };
  }

  const host = asString(raw.host);
  const message = asString(raw.message);
  if (!host || !message) {
    return { error: "host and message are required strings" };
  }

  const fieldsRaw = raw.fields;
  let fields: IngestEvent["fields"];
  if (fieldsRaw !== undefined) {
    if (!isRecord(fieldsRaw)) return { error: "fields must be an object" };
    fields = {};
    for (const [k, v] of Object.entries(fieldsRaw)) {
      if (
        v === null ||
        typeof v === "string" ||
        typeof v === "number" ||
        typeof v === "boolean"
      ) {
        fields[k] = v;
      }
    }
  }

  return {
    id: asString(raw.id) ?? "",
    timestamp,
    source: source as EventSource,
    host,
    message,
    event_id: asString(raw.event_id),
    src_ip: asString(raw.src_ip),
    dst_ip: asString(raw.dst_ip),
    dst_port: asNumber(raw.dst_port),
    src_user: asString(raw.src_user),
    process: asString(raw.process),
    command_line: asString(raw.command_line),
    fields,
  };
}

export function parseIngestBody(body: unknown): IngestEvent[] | ParseError {
  if (!isRecord(body)) return { error: "JSON body must be an object" };

  if (Array.isArray(body.events)) {
    const out: IngestEvent[] = [];
    for (let i = 0; i < body.events.length; i++) {
      const parsed = parseOne(body.events[i]);
      if ("error" in parsed) {
        return { error: `events[${i}]: ${parsed.error}` };
      }
      out.push(parsed);
    }
    if (out.length === 0) return { error: "events array is empty" };
    if (out.length > 200) return { error: "max 200 events per request" };
    return out;
  }

  const single = parseOne(body);
  if ("error" in single) return single;
  return [single];
}
