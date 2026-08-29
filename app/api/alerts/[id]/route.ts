import { NextResponse } from "next/server";
import { getAlert, getEvent } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(
  _request: Request,
  context: { params: { id: string } },
): NextResponse {
  const alert = getAlert(context.params.id);
  if (!alert) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const event = getEvent(alert.event_id);
  return NextResponse.json({ alert, event: event ?? null });
}
