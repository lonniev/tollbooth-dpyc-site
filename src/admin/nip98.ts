/**
 * Checks an `Authorization: Nostr` header the way `@tollbooth-dpyc/web`
 * `signRequest` builds one: kind 27235, tags `u`, `method`, and `payload`
 * (sha256 of the raw body). Verification uses nostr-tools' `verifyEvent`,
 * the same check the package uses.
 */
import { verifyEvent, type Event } from 'nostr-tools';

const PROOF_KIND = 27235;
const SKEW_SEC = 10 * 60;

export type Nip98Ok = { pubkey: string };
export type Nip98Err = { error: string };

async function sha256Hex(body: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function tag(event: Event, name: string): string | undefined {
  const found = event.tags.find((row) => row[0] === name);
  return found?.[1];
}

export async function verifyNip98(
  request: { method: string; url: string; body: string },
  authorization: string | null,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<Nip98Ok | Nip98Err> {
  if (!authorization?.startsWith('Nostr ')) return { error: 'Missing Nostr authorization' };
  const encoded = authorization.slice('Nostr '.length).trim();
  let event: Event;
  try {
    event = JSON.parse(atob(encoded)) as Event;
  } catch {
    return { error: 'Nostr authorization is not an event' };
  }
  if (event.kind !== PROOF_KIND) return { error: 'Not a NIP-98 event' };
  if (!verifyEvent(event)) return { error: 'Signature does not verify' };
  if (Math.abs(nowSec - event.created_at) > SKEW_SEC) return { error: 'Signed request is outside the time window' };
  if (tag(event, 'u') !== request.url) return { error: 'Signed URL does not match' };
  if (tag(event, 'method') !== request.method.toUpperCase()) return { error: 'Signed method does not match' };
  const payload = await sha256Hex(request.body);
  if (tag(event, 'payload') !== payload) return { error: 'Signed body does not match' };
  return { pubkey: event.pubkey };
}
