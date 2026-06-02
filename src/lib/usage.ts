import { prisma } from "@/lib/db";
import { aggregateUsageByOutputMode } from "@/lib/openai-pricing";
import { es } from "@/lib/i18n/es";

export async function getUserUsageStats(userId: string) {
  const sessions = await prisma.translationSession.findMany({
    where: { userId },
    select: {
      durationSeconds: true,
      status: true,
    },
  });

  const totalSessions = sessions.length;
  const totalActiveSeconds = sessions.reduce(
    (sum, session) => sum + session.durationSeconds,
    0,
  );

  return {
    totalSessions,
    totalActiveMinutes: Math.round(totalActiveSeconds / 60),
  };
}

export async function getAdminUsageOverview() {
  const sessions = await prisma.translationSession.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  const totalMinutes = Math.round(
    sessions.reduce((sum, session) => sum + session.durationSeconds, 0) / 60,
  );

  const endedSessions = sessions.filter((session) => session.status === "ended");
  const averageSessionDuration =
    endedSessions.length > 0
      ? Math.round(
          endedSessions.reduce((sum, session) => sum + session.durationSeconds, 0) /
            endedSessions.length,
        )
      : 0;

  const byUser = new Map<
    string,
    {
      userId: string;
      name: string;
      email: string;
      sessions: number;
      totalMinutes: number;
    }
  >();

  for (const session of sessions) {
    const existing = byUser.get(session.userId) ?? {
      userId: session.userId,
      name: session.user.name,
      email: session.user.email,
      sessions: 0,
      totalMinutes: 0,
    };
    existing.sessions += 1;
    existing.totalMinutes += Math.round(session.durationSeconds / 60);
    byUser.set(session.userId, existing);
  }

  const outputModeUsage = aggregateUsageByOutputMode(
    sessions.map((session) => ({
      outputMode: session.outputMode,
      durationSeconds: session.durationSeconds,
    })),
  );

  const outputModeLabels: Record<string, string> = {
    voice: es.translator.outputModeVoice,
    text: es.translator.outputModeText,
    voice_text: es.translator.outputModeVoiceText,
  };

  return {
    totalSessions: sessions.length,
    totalMinutes,
    averageSessionDuration,
    outputModeUsage,
    sessionsByUser: [...byUser.values()].sort((a, b) => b.totalMinutes - a.totalMinutes),
    lastSessions: sessions.slice(0, 50).map((session) => ({
      id: session.id,
      userId: session.userId,
      userName: session.user.name,
      userEmail: session.user.email,
      targetLanguage: session.targetLanguage,
      sourceLanguage: session.sourceLanguage,
      outputMode: session.outputMode,
      outputModeLabel: outputModeLabels[session.outputMode] ?? session.outputMode,
      status: session.status,
      endReason: session.endReason,
      durationSeconds: session.durationSeconds,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      createdAt: session.createdAt,
    })),
    stoppedByUser: sessions.filter((session) => session.endReason === "user_stopped").length,
    stoppedByLimit: sessions.filter((session) => session.endReason === "time_limit_reached")
      .length,
    stoppedByAdmin: sessions.filter((session) => session.endReason === "admin_stopped").length,
    failedSessions: sessions.filter((session) => session.status === "failed").length,
  };
}
