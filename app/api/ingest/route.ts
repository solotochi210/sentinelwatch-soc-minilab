import { NextResponse } from "next/server";
import { assignEventId } from "@/lib/pipeline";
import { parseIngestBody } from "@/lib/parse-ingest";
import { ingestEvents } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorized(): NextResponse {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

export async function POST(request: Request): Promise<NextResponse> {
  const expected = process.env.INGEST_TOKEN;
  if (!expected) {
    return NextResponse.json(
      { error: "INGEST_TOKEN is not configured on the server" },
      { status: 503 },
    );
  }

  const provided = request.headers.get("x-ingest-token");
  if (!provided || provided !== expected) {
    return unauthorized();
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const parsed = parseIngestBody(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const events = parsed.map(assignEventId);
  const origin = events.every((e) => e.source === "simulator")
    ? "simulator"
    : "live";
  const result = ingestEvents(events, origin);

  return NextResponse.json({
    accepted: events.length,
    alerts_created: result.alerts,
    incidents_touched: result.incidents,
    event_ids: events.map((e) => e.id),
  });
}
