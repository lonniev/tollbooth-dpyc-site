/**
 * One-time sign-in challenges. Stored beside the alias book in the same KV
 * namespace, under `challenge:<id>`, never under `aliases`.
 */

const PREFIX = 'challenge:';
export const CHALLENGE_TTL_MS = 5 * 60 * 1000;

export type ChallengeRecord = {
  expiresAt: string;
  used: boolean;
};

export type ChallengeStatus = 'ok' | 'expired' | 'replayed' | 'unknown';

export interface ChallengeStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

function key(id: string): string {
  return `${PREFIX}${id}`;
}

export async function issueChallenge(
  store: ChallengeStore,
  now = Date.now(),
): Promise<{ challenge: string; expiresAt: string }> {
  const challenge = crypto.randomUUID();
  const expiresAt = new Date(now + CHALLENGE_TTL_MS).toISOString();
  const record: ChallengeRecord = { expiresAt, used: false };
  await store.put(key(challenge), JSON.stringify(record));
  return { challenge, expiresAt };
}

export async function consumeChallenge(
  store: ChallengeStore,
  challenge: string,
  now = Date.now(),
): Promise<ChallengeStatus> {
  if (!/^[0-9a-f-]{36}$/i.test(challenge)) return 'unknown';
  const raw = await store.get(key(challenge));
  if (!raw) return 'unknown';
  let record: ChallengeRecord;
  try {
    record = JSON.parse(raw) as ChallengeRecord;
  } catch {
    return 'unknown';
  }
  if (record.used) return 'replayed';
  if (!record.expiresAt || Date.parse(record.expiresAt) <= now) return 'expired';
  record.used = true;
  await store.put(key(challenge), JSON.stringify(record));
  return 'ok';
}
