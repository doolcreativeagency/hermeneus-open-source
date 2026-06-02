import { describe, expect, it } from "vitest";
import { loginSchema, settingsSchema } from "@/lib/validators";

describe("validators", () => {
  it("validates login payloads", () => {
    expect(
      loginSchema.safeParse({ email: "user@example.com", password: "password123" })
        .success,
    ).toBe(true);
    expect(loginSchema.safeParse({ email: "bad", password: "short" }).success).toBe(
      false,
    );
  });

  it("validates admin settings payloads", () => {
    expect(
      settingsSchema.safeParse({
        maxActiveMinutesPerSession: 20,
        allowUserLanguageSelection: true,
      }).success,
    ).toBe(true);

    expect(
      settingsSchema.safeParse({ maxActiveMinutesPerSession: 0 }).success,
    ).toBe(false);

    expect(
      settingsSchema.safeParse({
        defaultOutputMode: "voice",
        allowedOutputModes: ["voice", "text"],
      }).success,
    ).toBe(true);
  });
});
