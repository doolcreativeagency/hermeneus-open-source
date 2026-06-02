import { describe, expect, it } from "vitest";
import {
  aggregateUsageByOutputMode,
  estimateSessionCostUsd,
  estimateSessionCostUsdFromSeconds,
  TRANSLATION_USD_PER_MINUTE,
} from "@/lib/openai-pricing";

describe("openai pricing", () => {
  it("estimates per-mode minute costs", () => {
    expect(estimateSessionCostUsd("voice", 10)).toBeCloseTo(10 * TRANSLATION_USD_PER_MINUTE);
    expect(estimateSessionCostUsd("text", 10)).toBeCloseTo(10 * TRANSLATION_USD_PER_MINUTE);
    expect(estimateSessionCostUsd("voice_text", 10)).toBeCloseTo(10 * TRANSLATION_USD_PER_MINUTE);
  });

  it("estimates from seconds", () => {
    expect(estimateSessionCostUsdFromSeconds("text", 120)).toBeCloseTo(
      2 * TRANSLATION_USD_PER_MINUTE,
    );
  });

  it("aggregates usage breakdown", () => {
    const breakdown = aggregateUsageByOutputMode([
      { outputMode: "voice", durationSeconds: 120 },
      { outputMode: "text", durationSeconds: 60 },
      { outputMode: "voice_text", durationSeconds: 180 },
    ]);

    expect(breakdown.voiceMinutes).toBe(2);
    expect(breakdown.textMinutes).toBe(1);
    expect(breakdown.voiceTextMinutes).toBe(3);
    expect(breakdown.estimatedCostUsd).toBeGreaterThan(0);
  });
});
