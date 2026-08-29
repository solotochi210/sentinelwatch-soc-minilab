import { NextResponse } from "next/server";
import { getIncident, updateIncidentStatus } from "@/lib/store";
import { INCIDENT_STATUSES, type IncidentStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export function GET(
  _request: Request,
  context: { params: { id: string } },
): NextResponse {
  const incident = getIncident(context.params.id);
  if (!incident) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return NextResponse.json({ incident });
}

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const status =
    typeof body === "object" && body !== null && "status" in body
      ? (body as { status: unknown }).status
      : undefined;

  if (typeof status !== "string" || !INCIDENT_STATUSES.includes(status as IncidentStatus)) {
    return NextResponse.json(
      { error: `status must be one of: ${INCIDENT_STATUSES.join(", ")}` },
      { status: 400 },
    );
  }

  const incident = updateIncidentStatus(context.params.id, status as IncidentStatus);
  if (!incident) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return NextResponse.json({ incident });
}
