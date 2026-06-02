import { NextResponse } from "next/server";
import { getActiveTranslationSessions } from "@/lib/active-sessions";
import { requireAdmin, unauthorizedResponse } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return unauthorizedResponse();
  }

  const sessions = await getActiveTranslationSessions();

  return NextResponse.json({
    sessions,
    polledAt: new Date().toISOString(),
  });
}
