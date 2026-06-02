import { describe, expect, it } from "vitest";
import {
  getRemainingSeconds,
  isSessionLimitReached,
  shouldWarnRemainingSeconds,
} from "@/lib/session-limit";

describe("session limit", () => {
  it("detects when the active limit is reached", () => {
    expect(isSessionLimitReached(1200, 1200)).toBe(true);
    expect(isSessionLimitReached(1199, 1200)).toBe(false);
  });

  it("calculates remaining seconds", () => {
    expect(getRemainingSeconds(90, 1200)).toBe(1110);
    expect(getRemainingSeconds(1300, 1200)).toBe(0);
  });

  it("warns only in the final minute", () => {
    expect(shouldWarnRemainingSeconds(60)).toBe(true);
    expect(shouldWarnRemainingSeconds(61)).toBe(false);
    expect(shouldWarnRemainingSeconds(0)).toBe(false);
  });
});
