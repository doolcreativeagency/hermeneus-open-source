import { describe, expect, it } from "vitest";
import {
  getPublicSettings,
  hasConfiguredOpenAiKey,
  sanitizeSettingsOutputModes,
} from "@/lib/settings";

describe("settings helpers", () => {
  it("does not expose encrypted API keys in public settings", () => {
    const settings = {
      id: "default",
      openaiApiKeyEncrypted: "encrypted-value",
      defaultSourceLanguage: "auto",
      defaultTargetLanguage: "es",
      allowedTargetLanguages: ["es", "fr"],
      allowUserLanguageSelection: true,
      maxActiveMinutesPerSession: 20,
      allowOriginalAudioLocally: false,
      showDebugToAdmin: false,
      defaultOutputMode: "voice",
      allowedOutputModes: ["voice", "text"],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const publicSettings = getPublicSettings(settings);
    expect(publicSettings.openaiConfigured).toBe(true);
    expect(publicSettings.defaultOutputMode).toBe("voice");
    expect(publicSettings.allowedOutputModes).toEqual(["voice", "text"]);
    expect(publicSettings).not.toHaveProperty("openaiApiKeyEncrypted");
    expect(JSON.stringify(publicSettings)).not.toContain("encrypted-value");
  });

  it("detects configured OpenAI keys", () => {
    expect(hasConfiguredOpenAiKey({ openaiApiKeyEncrypted: null })).toBe(false);
    expect(hasConfiguredOpenAiKey({ openaiApiKeyEncrypted: "abc" })).toBe(true);
  });

  it("sanitizes output mode settings", () => {
    const sanitized = sanitizeSettingsOutputModes({
      defaultOutputMode: "voice_text",
      allowedOutputModes: ["voice"],
    });
    expect(sanitized.allowedOutputModes).toEqual(["voice"]);
    expect(sanitized.defaultOutputMode).toBe("voice");
  });
});
