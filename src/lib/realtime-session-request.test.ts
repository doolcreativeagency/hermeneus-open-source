import { describe, expect, it } from "vitest";
import {
  assertModeSupportsTextTranslation,
  assertModeSupportsTranslation,
  parseOutputModeFromBody,
} from "@/lib/realtime-session-request";

const settings = {
  defaultOutputMode: "voice",
  allowedOutputModes: ["voice", "text"],
};

describe("realtime session request", () => {
  it("uses default output mode when omitted", () => {
    const result = parseOutputModeFromBody({}, settings);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.mode).toBe("voice");
    }
  });

  it("rejects disallowed output mode", () => {
    const result = parseOutputModeFromBody({ outputMode: "voice_text" }, settings);
    expect(result.ok).toBe(false);
  });

  it("allows translation API for all output modes", () => {
    expect(assertModeSupportsTranslation("voice").ok).toBe(true);
    expect(assertModeSupportsTranslation("text").ok).toBe(true);
    expect(assertModeSupportsTranslation("voice_text").ok).toBe(true);
  });

  it("validates text-only translation route", () => {
    expect(assertModeSupportsTextTranslation("text").ok).toBe(true);
    expect(assertModeSupportsTextTranslation("voice").ok).toBe(false);
  });
});
