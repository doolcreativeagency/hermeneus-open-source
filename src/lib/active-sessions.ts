import { prisma } from "@/lib/db";
import { toAthensIso } from "@/lib/datetime";

const ACTIVE_STATUSES = ["created", "connecting", "active"] as const;
const STALE_HEARTBEAT_MS = 45_000;
const STALE_CONNECTING_MS = 120_000;

export function isSessionConsideredActive(session: {
  status: string;
  lastHeartbeatAt: Date | null;
  createdAt: Date;
}) {
  if (!ACTIVE_STATUSES.includes(session.status as (typeof ACTIVE_STATUSES)[number])) {
    return false;
  }

  const now = Date.now();

  if (session.lastHeartbeatAt) {
    return now - session.lastHeartbeatAt.getTime() <= STALE_HEARTBEAT_MS;
  }

  return now - session.createdAt.getTime() <= STALE_CONNECTING_MS;
}

export async function getActiveTranslationSessions() {
  const cutoff = new Date(Date.now() - STALE_CONNECTING_MS);

  const sessions = await prisma.translationSession.findMany({
    where: {
      status: { in: [...ACTIVE_STATUSES] },
      OR: [
        { lastHeartbeatAt: { gte: new Date(Date.now() - STALE_HEARTBEAT_MS) } },
        {
          lastHeartbeatAt: null,
          createdAt: { gte: cutoff },
        },
      ],
    },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: [{ lastHeartbeatAt: "desc" }, { createdAt: "desc" }],
  });

  return sessions
    .filter(isSessionConsideredActive)
    .map((session) => ({
      id: session.id,
      userId: session.userId,
      userName: session.user.name,
      userEmail: session.user.email,
      sourceLanguage: session.sourceLanguage,
      targetLanguage: session.targetLanguage,
      status: session.status,
      durationSeconds: session.durationSeconds,
      clientIp: session.clientIp,
      clientCountry: session.clientCountry,
      clientCity: session.clientCity,
      connectedAt: session.connectedAt?.toISOString() ?? null,
      connectedAtAthens: toAthensIso(session.connectedAt),
      lastHeartbeatAt: session.lastHeartbeatAt?.toISOString() ?? null,
      lastHeartbeatAtAthens: toAthensIso(session.lastHeartbeatAt),
      createdAt: session.createdAt.toISOString(),
      createdAtAthens: toAthensIso(session.createdAt),
      isStale: false,
    }));
}

export async function adminStopTranslationSession(sessionId: string) {
  const session = await prisma.translationSession.findUnique({
    where: { id: sessionId },
  });

  if (!session) {
    return { ok: false as const, error: "not_found" };
  }

  if (session.status === "ended" || session.status === "failed") {
    return { ok: false as const, error: "already_closed" };
  }

  const now = new Date();

  await prisma.translationSession.update({
    where: { id: sessionId },
    data: {
      status: "ended",
      endReason: "admin_stopped",
      endedAt: now,
      adminStoppedAt: now,
    },
  });

  return { ok: true as const };
}
