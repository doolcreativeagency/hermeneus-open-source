import { t } from "@/lib/i18n";
import {
  getEffectiveOutputModesForUser,
  isOutputMode,
  isOutputModeAllowed,
  type OutputMode,
} from "@/lib/output-modes";

export function parseOutputModeFromBody(
  body: unknown,
  settings: { defaultOutputMode: string; allowedOutputModes: string[] },
): { ok: true; mode: OutputMode } | { ok: false; error: string } {
  const record = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const { defaultMode, allowed } = getEffectiveOutputModesForUser(
    settings.allowedOutputModes as OutputMode[],
    settings.defaultOutputMode,
  );

  const requested =
    typeof record.outputMode === "string" ? record.outputMode : defaultMode;

  if (!isOutputMode(requested)) {
    return { ok: false, error: t.api.invalidOutputMode };
  }

  if (!isOutputModeAllowed(requested, allowed)) {
    return { ok: false, error: t.api.outputModeNotAllowed };
  }

  return { ok: true, mode: requested };
}

/** All output modes use the realtime translation API (gpt-realtime-translate). */
export function assertModeSupportsTranslation(_mode: OutputMode) {
  return { ok: true as const };
}

/** Text-only sessions use the translation API and read translated text deltas. */
export function assertModeSupportsTextTranslation(mode: OutputMode) {
  if (mode !== "text") {
    return { ok: false as const, error: t.api.outputModeNotAllowed };
  }
  return { ok: true as const };
}
