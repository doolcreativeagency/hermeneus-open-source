import { RateLimiterMemory } from "rate-limiter-flexible";

const loginLimiter = new RateLimiterMemory({
  points: 10,
  duration: 60 * 15,
});

const sessionLimiter = new RateLimiterMemory({
  points: 30,
  duration: 60,
});

export async function consumeLoginLimit(key: string) {
  try {
    await loginLimiter.consume(key);
    return true;
  } catch {
    return false;
  }
}

export async function consumeSessionCreationLimit(key: string) {
  try {
    await sessionLimiter.consume(key);
    return true;
  } catch {
    return false;
  }
}
