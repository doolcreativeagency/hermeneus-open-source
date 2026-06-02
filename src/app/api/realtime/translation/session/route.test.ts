import { describe, expect, it } from "vitest";
import {
  assertModeSupportsTranslation,
  parseOutputModeFromBody,
} from "@/lib/realtime-session-request";

describe("translation session route guards", () => {
  it("rejects disallowed output mode for translation", () => {
    const settings = {
      defaultOutputMode: "voice",
      allowedOutputModes: ["voice", "text"],
    };

    const result = parseOutputModeFromBody({ outputMode: "voice_text" }, settings);
    expect(result.ok).toBe(false);
  });

  it("allows text mode on translation endpoint", () => {
    const settings = {
      defaultOutputMode: "text",
      allowedOutputModes: ["voice", "text"],
    };

    const parsed = parseOutputModeFromBody({ outputMode: "text" }, settings);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(assertModeSupportsTranslation(parsed.mode).ok).toBe(true);
    }
  });
});
