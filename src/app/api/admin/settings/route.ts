import { NextResponse } from "next/server";
import { requireAdmin, forbiddenResponse } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { sanitizeAllowedLanguages } from "@/lib/languages";
import { sanitizeSettingsOutputModes } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { getOrCreateSettings, hasConfiguredOpenAiKey } from "@/lib/settings";
import { t } from "@/lib/i18n";
import { settingsSchema } from "@/lib/validators";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return forbiddenResponse();
  }

  const settings = await getOrCreateSettings();

  return NextResponse.json({
    defaultSourceLanguage: settings.defaultSourceLanguage,
    defaultTargetLanguage: settings.defaultTargetLanguage,
    allowedTargetLanguages: settings.allowedTargetLanguages,
    allowUserLanguageSelection: settings.allowUserLanguageSelection,
    maxActiveMinutesPerSession: settings.maxActiveMinutesPerSession,
    allowOriginalAudioLocally: settings.allowOriginalAudioLocally,
    showDebugToAdmin: settings.showDebugToAdmin,
    defaultOutputMode: settings.defaultOutputMode,
    allowedOutputModes: settings.allowedOutputModes,
    openaiConfigured: hasConfiguredOpenAiKey(settings),
    hasOpenAiApiKey: hasConfiguredOpenAiKey(settings),
  });
}

export async function PUT(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return forbiddenResponse();
  }

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t.api.invalidSettings }, { status: 400 });
  }

  await getOrCreateSettings();
  const data: Record<string, unknown> = {};

  if (parsed.data.defaultSourceLanguage !== undefined) {
    data.defaultSourceLanguage = parsed.data.defaultSourceLanguage;
  }
  if (parsed.data.defaultTargetLanguage !== undefined) {
    data.defaultTargetLanguage = parsed.data.defaultTargetLanguage;
  }
  if (parsed.data.allowedTargetLanguages !== undefined) {
    data.allowedTargetLanguages = sanitizeAllowedLanguages(
      parsed.data.allowedTargetLanguages,
    );
  }
  if (parsed.data.allowUserLanguageSelection !== undefined) {
    data.allowUserLanguageSelection = parsed.data.allowUserLanguageSelection;
  }
  if (parsed.data.maxActiveMinutesPerSession !== undefined) {
    data.maxActiveMinutesPerSession = parsed.data.maxActiveMinutesPerSession;
  }
  if (parsed.data.allowOriginalAudioLocally !== undefined) {
    data.allowOriginalAudioLocally = parsed.data.allowOriginalAudioLocally;
  }
  if (parsed.data.showDebugToAdmin !== undefined) {
    data.showDebugToAdmin = parsed.data.showDebugToAdmin;
  }

  if (
    parsed.data.defaultOutputMode !== undefined ||
    parsed.data.allowedOutputModes !== undefined
  ) {
    const outputModes = sanitizeSettingsOutputModes({
      defaultOutputMode: parsed.data.defaultOutputMode,
      allowedOutputModes: parsed.data.allowedOutputModes,
    });
    data.defaultOutputMode = outputModes.defaultOutputMode;
    data.allowedOutputModes = outputModes.allowedOutputModes;
  }

  if (parsed.data.openaiApiKey && parsed.data.openaiApiKey.length > 0) {
    if (!parsed.data.openaiApiKey.startsWith("sk-")) {
      return NextResponse.json({ error: t.api.invalidOpenAiKeyFormat }, { status: 400 });
    }
    data.openaiApiKeyEncrypted = encryptSecret(parsed.data.openaiApiKey);
  }

  const settings = await prisma.appSettings.update({
    where: { id: "default" },
    data,
  });

  return NextResponse.json({
    defaultSourceLanguage: settings.defaultSourceLanguage,
    defaultTargetLanguage: settings.defaultTargetLanguage,
    allowedTargetLanguages: settings.allowedTargetLanguages,
    allowUserLanguageSelection: settings.allowUserLanguageSelection,
    maxActiveMinutesPerSession: settings.maxActiveMinutesPerSession,
    allowOriginalAudioLocally: settings.allowOriginalAudioLocally,
    showDebugToAdmin: settings.showDebugToAdmin,
    defaultOutputMode: settings.defaultOutputMode,
    allowedOutputModes: settings.allowedOutputModes,
    openaiConfigured: hasConfiguredOpenAiKey(settings),
    hasOpenAiApiKey: hasConfiguredOpenAiKey(settings),
  });
}
