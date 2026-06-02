import { NextResponse } from "next/server";
import { requireAuth, unauthorizedResponse } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getOrCreateSettings } from "@/lib/settings";
import { t } from "@/lib/i18n";
import { heartbeatSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth();
  if (!user) {
    return unauthorizedResponse();
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = heartbeatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid heartbeat" }, { status: 400 });
  }

  const session = await prisma.translationSession.findFirst({
    where: { id, userId: user.id },
  });

  if (!session) {
    return NextResponse.json({ error: t.api.sessionNotFound }, { status: 404 });
  }

  if (session.status === "ended" || session.status === "failed") {
    const forceEnd = session.endReason === "admin_stopped";
    return NextResponse.json(
      {
        error: t.api.sessionAlreadyClosed,
        forceEnd,
        endReason: session.endReason,
      },
      { status: 409 },
    );
  }

  const settings = await getOrCreateSettings();
  const maxActiveSeconds = settings.maxActiveMinutesPerSession * 60;
  const activeSeconds = parsed.data.activeSeconds;
  const now = new Date();

  const updated = await prisma.translationSession.update({
    where: { id },
    data: {
      status: "active",
      startedAt: session.startedAt ?? now,
      lastHeartbeatAt: now,
      durationSeconds: activeSeconds,
    },
  });

  const limitReached = activeSeconds >= maxActiveSeconds;

  return NextResponse.json({
    ok: true,
    activeSeconds: updated.durationSeconds,
    maxActiveSeconds,
    limitReached,
    remainingSeconds: Math.max(0, maxActiveSeconds - activeSeconds),
  });
}
