import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(): NextResponse {
  return NextResponse.json({ incidents: getSnapshot().incidents });
}
