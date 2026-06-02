import { NextResponse } from "next/server";
import { requireAuth, unauthorizedResponse } from "@/lib/auth";
import { isValidTargetLanguage } from "@/lib/languages";
import { createTranslationClientSecret } from "@/lib/openai";
import { prisma } from "@/lib/db";
import { consumeSessionCreationLimit } from "@/lib/rate-limit";
import {
  assertModeSupportsTextTranslation,
  parseOutputModeFromBody,
} from "@/lib/realtime-session-request";
import { createRealtimeSessionRecord } from "@/lib/realtime-session-bootstrap";
import { getOpenAiApiKey, getOrCreateSettings } from "@/lib/settings";
import { t } from "@/lib/i18n";
import { transcriptionSessionSchema } from "@/lib/validators";

/**
 * Text-only mode uses gpt-realtime-translate and returns translated text deltas
 * (not gpt-realtime-whisper transcription). Kept as a dedicated route for clarity.
 */
export async function POST(request: Request) {
  const user = await requireAuth();
  if (!user) {
    return unauthorizedResponse();
  }

  const body = await request.json().catch(() => ({}));
  const parsed = transcriptionSessionSchema.safeParse(body);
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

  const textCheck = assertModeSupportsTextTranslation(modeResult.mode);
  if (!textCheck.ok) {
    return NextResponse.json({ error: textCheck.error }, { status: 400 });
  }

  const targetLanguage = parsed.data.targetLanguage ?? settings.defaultTargetLanguage;

  if (!isValidTargetLanguage(targetLanguage, settings.allowedTargetLanguages)) {
    return NextResponse.json({ error: t.api.invalidTargetLanguage }, { status: 400 });
  }

  const sourceLanguage = parsed.data.sourceLanguage ?? settings.defaultSourceLanguage;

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

  const localSession = await createRealtimeSessionRecord({
    request,
    userId: user.id,
    sourceLanguage,
    targetLanguage,
    outputMode: "text",
  });

  await prisma.translationSession.update({
    where: { id: localSession.id },
    data: { status: "connecting" },
  });

  return NextResponse.json({
    sessionId: localSession.id,
    clientSecret: openai.clientSecret,
    outputMode: "text",
    maxActiveSeconds: settings.maxActiveMinutesPerSession * 60,
    targetLanguage,
  });
}
