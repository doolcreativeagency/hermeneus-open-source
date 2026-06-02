/** USD per active minute — adjust in one place when OpenAI pricing changes. */
export const TRANSLATION_USD_PER_MINUTE = 0.034;
export const TRANSCRIPTION_USD_PER_MINUTE = 0.017;

export function estimateSessionCostUsd(mode: string, activeMinutes: number) {
  const minutes = Math.max(0, activeMinutes);

  switch (mode) {
    case "voice":
    case "text":
    case "voice_text":
      // Text and voice+text use gpt-realtime-translate (translated text deltas + optional audio).
      return minutes * TRANSLATION_USD_PER_MINUTE;
    default:
      return minutes * TRANSLATION_USD_PER_MINUTE;
  }
}

export function estimateSessionCostUsdFromSeconds(mode: string, activeSeconds: number) {
  return estimateSessionCostUsd(mode, activeSeconds / 60);
}

export type OutputModeUsageBreakdown = {
  voiceMinutes: number;
  textMinutes: number;
  voiceTextMinutes: number;
  estimatedCostUsd: number;
};

export function aggregateUsageByOutputMode(
  sessions: { outputMode: string; durationSeconds: number }[],
): OutputModeUsageBreakdown {
  let voiceSeconds = 0;
  let textSeconds = 0;
  let voiceTextSeconds = 0;

  for (const session of sessions) {
    switch (session.outputMode) {
      case "text":
        textSeconds += session.durationSeconds;
        break;
      case "voice_text":
        voiceTextSeconds += session.durationSeconds;
        break;
      default:
        voiceSeconds += session.durationSeconds;
        break;
    }
  }

  const voiceMinutes = Math.round(voiceSeconds / 60);
  const textMinutes = Math.round(textSeconds / 60);
  const voiceTextMinutes = Math.round(voiceTextSeconds / 60);

  const estimatedCostUsd =
    estimateSessionCostUsd("voice", voiceMinutes) +
    estimateSessionCostUsd("text", textMinutes) +
    estimateSessionCostUsd("voice_text", voiceTextMinutes);

  return {
    voiceMinutes,
    textMinutes,
    voiceTextMinutes,
    estimatedCostUsd: Math.round(estimatedCostUsd * 100) / 100,
  };
}

export function formatUsd(amount: number) {
  return `$${amount.toFixed(2)}`;
}
