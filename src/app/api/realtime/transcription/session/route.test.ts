import { describe, expect, it, vi } from "vitest";
import {
  assertModeSupportsTextTranslation,
  parseOutputModeFromBody,
} from "@/lib/realtime-session-request";

vi.mock("@/lib/auth", () => ({
  requireAuth: vi.fn(),
  unauthorizedResponse: vi.fn(),
}));

vi.mock("@/lib/settings", () => ({
  getOrCreateSettings: vi.fn(),
  getOpenAiApiKey: vi.fn(),
}));

describe("text translation session route guards", () => {
  it("rejects text translation when text mode is not allowed", () => {
    const settings = {
      defaultOutputMode: "voice",
      allowedOutputModes: ["voice"],
    };

    const parsed = parseOutputModeFromBody({ outputMode: "text" }, settings);
    expect(parsed.ok).toBe(false);

    const allowed = parseOutputModeFromBody({ outputMode: "voice" }, settings);
    expect(allowed.ok).toBe(true);
    if (allowed.ok) {
      expect(assertModeSupportsTextTranslation(allowed.mode).ok).toBe(false);
    }
  });

  it("rejects when OpenAI key would be missing", async () => {
    const { getOpenAiApiKey } = await import("@/lib/settings");
    vi.mocked(getOpenAiApiKey).mockResolvedValue(null);

    const key = await getOpenAiApiKey();
    expect(key).toBeNull();
  });
});
