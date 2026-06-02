import { describe, expect, it } from "vitest";
import { extractClientSecret } from "@/lib/openai";

describe("extractClientSecret", () => {
  it("reads value from multiple response shapes", () => {
    expect(extractClientSecret({ value: "secret-1" })).toBe("secret-1");
    expect(extractClientSecret({ client_secret: "secret-2" })).toBe("secret-2");
    expect(
      extractClientSecret({ client_secret: { value: "secret-3" } }),
    ).toBe("secret-3");
    expect(extractClientSecret({})).toBeNull();
  });
});
