import { NextResponse } from "next/server";
import { adminStopTranslationSession } from "@/lib/active-sessions";
import { requireAdmin, unauthorizedResponse } from "@/lib/auth";
import { t } from "@/lib/i18n";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return unauthorizedResponse();
  }

  const { id } = await context.params;
  const result = await adminStopTranslationSession(id);

  if (!result.ok) {
    if (result.error === "not_found") {
      return NextResponse.json({ error: t.api.sessionNotFound }, { status: 404 });
    }
    return NextResponse.json({ error: t.api.sessionAlreadyClosed }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
