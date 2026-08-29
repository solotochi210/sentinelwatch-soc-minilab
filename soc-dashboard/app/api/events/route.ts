import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request): NextResponse {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").toLowerCase();
  const source = searchParams.get("source");
  const host = searchParams.get("host");
  const limit = Math.min(Number(searchParams.get("limit") ?? 200) || 200, 500);

  let events = getSnapshot().events;
  if (source) events = events.filter((e) => e.source === source);
  if (host) events = events.filter((e) => e.host === host);
  if (q) {
    events = events.filter((e) =>
      `${e.message} ${e.host} ${e.src_ip ?? ""} ${e.command_line ?? ""}`
        .toLowerCase()
        .includes(q),
    );
  }

  return NextResponse.json({ events: events.slice(0, limit) });
}
