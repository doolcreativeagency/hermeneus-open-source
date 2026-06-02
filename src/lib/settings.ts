import { decryptSecret } from "@/lib/crypto";
import { sanitizeAllowedLanguages } from "@/lib/languages";
import {
  getEffectiveOutputModesForUser,
  sanitizeAllowedOutputModes,
  type OutputMode,
} from "@/lib/output-modes";
import { prisma } from "@/lib/db";

export async function getOrCreateSettings() {
  const existing = await prisma.appSettings.findUnique({ where: { id: "default" } });
  if (existing) {
    return existing;
  }

  return prisma.appSettings.create({ data: { id: "default" } });
}

export async function getOpenAiApiKey(): Promise<string | null> {
  const settings = await getOrCreateSettings();
  if (!settings.openaiApiKeyEncrypted) {
    return null;
  }

  try {
    return decryptSecret(settings.openaiApiKeyEncrypted);
  } catch {
    return null;
  }
}

export function hasConfiguredOpenAiKey(settings: { openaiApiKeyEncrypted: string | null }) {
  return Boolean(settings.openaiApiKeyEncrypted);
}

export function getPublicSettings(settings: Awaited<ReturnType<typeof getOrCreateSettings>>) {
  const outputModes = getEffectiveOutputModesForUser(
    sanitizeAllowedOutputModes(settings.allowedOutputModes),
    settings.defaultOutputMode,
  );

  return {
    defaultSourceLanguage: settings.defaultSourceLanguage,
    defaultTargetLanguage: settings.defaultTargetLanguage,
    allowedTargetLanguages: sanitizeAllowedLanguages(settings.allowedTargetLanguages),
    allowUserLanguageSelection: settings.allowUserLanguageSelection,
    maxActiveMinutesPerSession: settings.maxActiveMinutesPerSession,
    allowOriginalAudioLocally: settings.allowOriginalAudioLocally,
    openaiConfigured: hasConfiguredOpenAiKey(settings),
    defaultOutputMode: outputModes.defaultMode,
    allowedOutputModes: outputModes.allowed,
  };
}

export function sanitizeSettingsOutputModes(settings: {
  defaultOutputMode?: string;
  allowedOutputModes?: string[];
}) {
  const allowed = sanitizeAllowedOutputModes(
    settings.allowedOutputModes ?? (["voice", "text"] as OutputMode[]),
  );
  const defaultOutputMode = getEffectiveOutputModesForUser(
    allowed,
    settings.defaultOutputMode ?? "voice",
  ).defaultMode;

  return { defaultOutputMode, allowedOutputModes: allowed };
}
