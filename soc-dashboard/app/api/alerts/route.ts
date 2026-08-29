import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/store";
import { SEVERITIES, type Severity } from "@/lib/types";

export const dynamic = "force-dynamic";

export function GET(request: Request): NextResponse {
  const { searchParams } = new URL(request.url);
  const sev = searchParams.get("severity");
  let alerts = getSnapshot().alerts;
  if (sev && SEVERITIES.includes(sev as Severity)) {
    alerts = alerts.filter((a) => a.severity === sev);
  }
  return NextResponse.json({ alerts });
}
