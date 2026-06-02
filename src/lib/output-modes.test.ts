import { describe, expect, it } from "vitest";
import {
  getEffectiveOutputModesForUser,
  isOutputMode,
  modeNeedsText,
  modeNeedsVoice,
  resolveDefaultOutputMode,
  sanitizeAllowedOutputModes,
} from "@/lib/output-modes";

describe("output modes", () => {
  it("validates known modes", () => {
    expect(isOutputMode("voice")).toBe(true);
    expect(isOutputMode("text")).toBe(true);
    expect(isOutputMode("voice_text")).toBe(true);
    expect(isOutputMode("invalid")).toBe(false);
  });

  it("sanitizes allowed modes with fallback", () => {
    expect(sanitizeAllowedOutputModes(["voice", "nope", "text"])).toEqual(["voice", "text"]);
    expect(sanitizeAllowedOutputModes([])).toEqual(["voice", "text"]);
  });

  it("falls back default when configured default is not allowed", () => {
    expect(resolveDefaultOutputMode("voice_text", ["voice", "text"])).toBe("voice");
    expect(resolveDefaultOutputMode("text", ["text"])).toBe("text");
  });

  it("resolves effective modes for users", () => {
    const result = getEffectiveOutputModesForUser(["voice"], "text");
    expect(result.allowed).toEqual(["voice"]);
    expect(result.defaultMode).toBe("voice");
  });

  it("detects service requirements per mode", () => {
    expect(modeNeedsVoice("voice")).toBe(true);
    expect(modeNeedsVoice("text")).toBe(false);
    expect(modeNeedsText("voice_text")).toBe(true);
    expect(modeNeedsText("voice")).toBe(false);
  });
});
