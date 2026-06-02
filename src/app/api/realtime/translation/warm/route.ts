import { NextResponse } from "next/server";
import { requireAuth, unauthorizedResponse } from "@/lib/auth";
import { isValidTargetLanguage } from "@/lib/languages";
import { t } from "@/lib/i18n";
import { createTranslationClientSecret } from "@/lib/openai";
import { consumeSessionCreationLimit } from "@/lib/rate-limit";
import { parseOutputModeFromBody } from "@/lib/realtime-session-request";
import { getOpenAiApiKey, getOrCreateSettings } from "@/lib/settings";
import { storeWarmSecret } from "@/lib/warm-secrets";
import { translationSessionSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const user = await requireAuth();
  if (!user) {
    return unauthorizedResponse();
  }

  const allowed = await consumeSessionCreationLimit(user.id);
  if (!allowed) {
    return NextResponse.json({ error: t.api.tooManySessionRequests }, { status: 429 });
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

  const targetLanguage = parsed.data.targetLanguage ?? settings.defaultTargetLanguage;

  if (!isValidTargetLanguage(targetLanguage, settings.allowedTargetLanguages)) {
    return NextResponse.json({ error: t.api.invalidTargetLanguage }, { status: 400 });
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

  storeWarmSecret(user.id, targetLanguage, openai.clientSecret);

  return NextResponse.json({
    ok: true,
    targetLanguage,
    expiresAt: Date.now() + 55_000,
    maxActiveSeconds: settings.maxActiveMinutesPerSession * 60,
  });
}
