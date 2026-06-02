type WarmEntry = {
  clientSecret: string;
  targetLanguage: string;
  expiresAt: number;
};

const warmSecrets = new Map<string, WarmEntry>();

const TTL_MS = 55_000;

export function storeWarmSecret(userId: string, targetLanguage: string, clientSecret: string) {
  warmSecrets.set(userId, {
    clientSecret,
    targetLanguage,
    expiresAt: Date.now() + TTL_MS,
  });
}

export function consumeWarmSecret(userId: string, targetLanguage: string) {
  const entry = warmSecrets.get(userId);
  if (!entry) {
    return null;
  }

  if (entry.targetLanguage !== targetLanguage || entry.expiresAt < Date.now()) {
    warmSecrets.delete(userId);
    return null;
  }

  warmSecrets.delete(userId);
  return entry.clientSecret;
}

export function clearWarmSecret(userId: string) {
  warmSecrets.delete(userId);
}
