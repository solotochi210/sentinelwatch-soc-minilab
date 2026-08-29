import { NextResponse } from "next/server";
import { RULE_LIBRARY, serializeRule } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export function GET(): NextResponse {
  return NextResponse.json({ rules: RULE_LIBRARY.map(serializeRule) });
}
