import type { NextRequest } from "next/server";
import { issueSession } from "lib/lead-session";

export function POST(req: NextRequest) {
  try {
    return issueSession(req);
  } catch {
    return new Response(null, { status: 503 });
  }
}
