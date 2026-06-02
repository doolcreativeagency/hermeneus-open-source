import { prisma } from "@/lib/db";
import { getClientIp, resolveClientGeo } from "@/lib/request-client";
import { sessionModelFieldsForMode } from "@/lib/realtime-session-fields";
import type { OutputMode } from "@/lib/output-modes";

export async function createRealtimeSessionRecord(params: {
  request: Request;
  userId: string;
  sourceLanguage: string;
  targetLanguage: string;
  outputMode: OutputMode;
}) {
  const clientIp = getClientIp(params.request);
  const geo = await resolveClientGeo(clientIp);
  const connectedAt = new Date();
  const modelFields = sessionModelFieldsForMode(params.outputMode);

  return prisma.translationSession.create({
    data: {
      userId: params.userId,
      sourceLanguage: params.sourceLanguage,
      targetLanguage: params.targetLanguage,
      status: "created",
      clientIp,
      clientCountry: geo.country,
      clientCity: geo.city,
      connectedAt,
      ...modelFields,
    },
  });
}
