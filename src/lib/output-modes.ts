export const OUTPUT_MODES = ["voice", "text", "voice_text"] as const;

export type OutputMode = (typeof OUTPUT_MODES)[number];

export const DEFAULT_ALLOWED_OUTPUT_MODES: OutputMode[] = ["voice", "text"];
export const DEFAULT_OUTPUT_MODE: OutputMode = "voice";

export function isOutputMode(value: string): value is OutputMode {
  return OUTPUT_MODES.includes(value as OutputMode);
}

export function sanitizeAllowedOutputModes(modes: string[]): OutputMode[] {
  const unique = [...new Set(modes.filter(isOutputMode))];
  return unique.length > 0 ? unique : [...DEFAULT_ALLOWED_OUTPUT_MODES];
}

export function resolveDefaultOutputMode(
  configuredDefault: string,
  allowed: OutputMode[],
): OutputMode {
  if (isOutputMode(configuredDefault) && allowed.includes(configuredDefault)) {
    return configuredDefault;
  }

  return allowed[0] ?? DEFAULT_OUTPUT_MODE;
}

export function isOutputModeAllowed(mode: OutputMode, allowed: string[]): boolean {
  return allowed.includes(mode);
}

export function modeNeedsVoice(mode: OutputMode): boolean {
  return mode === "voice" || mode === "voice_text";
}

export function modeNeedsText(mode: OutputMode): boolean {
  return mode === "text" || mode === "voice_text";
}

export function getEffectiveOutputModesForUser(
  allowed: OutputMode[],
  configuredDefault: string,
): { allowed: OutputMode[]; defaultMode: OutputMode } {
  const sanitized = sanitizeAllowedOutputModes(allowed);
  return {
    allowed: sanitized,
    defaultMode: resolveDefaultOutputMode(configuredDefault, sanitized),
  };
}
