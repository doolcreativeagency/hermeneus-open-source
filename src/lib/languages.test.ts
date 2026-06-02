import { describe, expect, it } from "vitest";
import { isValidTargetLanguage, sanitizeAllowedLanguages } from "@/lib/languages";

describe("languages", () => {
  it("validates allowed target languages", () => {
    expect(isValidTargetLanguage("es", ["es", "fr"])).toBe(true);
    expect(isValidTargetLanguage("xx", ["es", "fr"])).toBe(false);
    expect(isValidTargetLanguage("es", ["fr"])).toBe(false);
  });

  it("sanitizes unsupported language codes", () => {
    expect(sanitizeAllowedLanguages(["es", "invalid", "fr", "es"])).toEqual([
      "es",
      "fr",
    ]);
  });
});
