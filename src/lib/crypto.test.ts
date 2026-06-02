import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, hashSafetyIdentifier } from "@/lib/crypto";

describe("crypto", () => {
  const previousKey = process.env.ENCRYPTION_KEY;
  const previousSalt = process.env.SAFETY_SALT;

  beforeEach(() => {
    process.env.ENCRYPTION_KEY =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    process.env.SAFETY_SALT = "test-salt";
  });

  afterEach(() => {
    process.env.ENCRYPTION_KEY = previousKey;
    process.env.SAFETY_SALT = previousSalt;
  });

  it("encrypts and decrypts secrets", () => {
    const encrypted = encryptSecret("sk-test-key");
    expect(encrypted).not.toContain("sk-test-key");
    expect(decryptSecret(encrypted)).toBe("sk-test-key");
  });

  it("creates stable safety identifiers", () => {
    const first = hashSafetyIdentifier("user-1");
    const second = hashSafetyIdentifier("user-1");
    const other = hashSafetyIdentifier("user-2");

    expect(first).toBe(second);
    expect(first).not.toBe(other);
    expect(first).toHaveLength(64);
  });
});
