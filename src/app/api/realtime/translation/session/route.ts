import { NextResponse } from "next/server";
import { requireAuth, unauthorizedResponse } from "@/lib/auth";
import { isValidTargetLanguage } from "@/lib/languages";
import { createTranslationClientSecret } from "@/lib/openai";
import { prisma } from "@/lib/db";
import { consumeSessionCreationLimit } from "@/lib/rate-limit";
import { parseOutputModeFromBody } from "@/lib/realtime-session-request";
import { createRealtimeSessionRecord } from "@/lib/realtime-session-bootstrap";
import { getOpenAiApiKey, getOrCreateSettings } from "@/lib/settings";
import { t } from "@/lib/i18n";
import { consumeWarmSecret } from "@/lib/warm-secrets";
import { translationSessionSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const user = await requireAuth();
  if (!user) {
    return unauthorizedResponse();
  }

  const body = await request.json().catch(() => ({}));
  const parsed = translationSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t.api.invalidRequest }, { status: 400 });
  }

  const settings = await getOrCreateSettings();
  const apiKey = await getOpenAiApiKey();

  if (!apiKey) {
    return NextResponse.json(
      { error: t.api.translatorNotConfigured, code: "openai_not_configured" },
      { status: 503 },
    );
  }

  const modeResult = parseOutputModeFromBody(body, settings);
  if (!modeResult.ok) {
    return NextResponse.json({ error: modeResult.error }, { status: 400 });
  }

  const outputMode = modeResult.mode;
  const targetLanguage = parsed.data.targetLanguage ?? settings.defaultTargetLanguage;

  if (!isValidTargetLanguage(targetLanguage, settings.allowedTargetLanguages)) {
    return NextResponse.json({ error: t.api.invalidTargetLanguage }, { status: 400 });
  }

  const sourceLanguage = parsed.data.sourceLanguage ?? settings.defaultSourceLanguage;

  const warmedSecret = consumeWarmSecret(user.id, targetLanguage);

  const localSessionPromise = createRealtimeSessionRecord({
    request,
    userId: user.id,
    sourceLanguage,
    targetLanguage,
    outputMode,
  });

  let clientSecret = warmedSecret;

  if (!clientSecret) {
    const allowed = await consumeSessionCreationLimit(user.id);
    if (!allowed) {
      return NextResponse.json({ error: t.api.tooManySessionRequests }, { status: 429 });
    }

    const openai = await createTranslationClientSecret({
      apiKey,
      userId: user.id,
      targetLanguage,
    });

    if (!openai.ok) {
      return NextResponse.json(
        { error: openai.message ?? t.api.openAiSessionFailed, code: "openai_session_failed" },
        { status: 502 },
      );
    }

    clientSecret = openai.clientSecret;
  }

  const localSession = await localSessionPromise;

  await prisma.translationSession.update({
    where: { id: localSession.id },
    data: { status: "connecting" },
  });

  return NextResponse.json({
    sessionId: localSession.id,
    clientSecret,
    outputMode,
    maxActiveSeconds: settings.maxActiveMinutesPerSession * 60,
    allowOriginalAudioLocally: settings.allowOriginalAudioLocally,
    targetLanguage,
    warmed: Boolean(warmedSecret),
  });
}
