/** What the Prime Authority signs. No key material. */

export const PROOF_KIND = 27235;

export async function sha256Hex(body: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function signBrief(pageOrigin: string, challenge: string): Promise<{
  url: string;
  method: 'POST';
  body: string;
  payload: string;
  command: string;
}> {
  const url = new URL('/api/admin/verify', pageOrigin).href;
  const body = JSON.stringify({ challenge });
  const payload = await sha256Hex(body);
  const command = `nak event -k ${PROOF_KIND} -c '' -t u='${url}' -t method=POST -t payload='${payload}'`;
  return { url, method: 'POST', body, payload, command };
}

export function authorizationFromEvent(event: unknown): string {
  return `Nostr ${btoa(JSON.stringify(event))}`;
}
