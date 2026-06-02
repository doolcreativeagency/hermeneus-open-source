import { NextResponse } from "next/server";
import { requireAuth, unauthorizedResponse } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { prisma } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth();
  if (!user) {
    return unauthorizedResponse();
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const endReason =
    typeof body.endReason === "string" ? body.endReason : "user_stopped";
  const activeSeconds =
    typeof body.activeSeconds === "number" && body.activeSeconds >= 0
      ? Math.floor(body.activeSeconds)
      : undefined;

  const session = await prisma.translationSession.findFirst({
    where: { id, userId: user.id },
  });

  if (!session) {
    return NextResponse.json({ error: t.api.sessionNotFound }, { status: 404 });
  }

  if (session.status === "ended" || session.status === "failed") {
    return NextResponse.json({ ok: true });
  }

  const validReasons = [
    "user_stopped",
    "time_limit_reached",
    "connection_failed",
    "permission_denied",
    "server_error",
    "admin_stopped",
  ] as const;

  const reason = validReasons.includes(endReason as (typeof validReasons)[number])
    ? (endReason as (typeof validReasons)[number])
    : "user_stopped";

  await prisma.translationSession.update({
    where: { id },
    data: {
      status: reason === "server_error" || reason === "connection_failed" ? "failed" : "ended",
      endReason: reason,
      endedAt: new Date(),
      durationSeconds: activeSeconds ?? session.durationSeconds,
    },
  });

  return NextResponse.json({ ok: true });
}
