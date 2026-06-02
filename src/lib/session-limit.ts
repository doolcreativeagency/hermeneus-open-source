export function isSessionLimitReached(activeSeconds: number, maxActiveSeconds: number) {
  return activeSeconds >= maxActiveSeconds;
}

export function getRemainingSeconds(activeSeconds: number, maxActiveSeconds: number) {
  return Math.max(0, maxActiveSeconds - activeSeconds);
}

export function shouldWarnRemainingSeconds(remainingSeconds: number) {
  return remainingSeconds <= 60 && remainingSeconds > 0;
}
