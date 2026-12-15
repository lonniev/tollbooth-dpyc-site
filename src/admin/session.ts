import { isNpub } from '@tollbooth-dpyc/web';

export const SESSION_COOKIE = 'dpyc_admin';
export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

const enc = new TextEncoder();

type Payload = { npub: string; exp: number };

function bytesToB64Url(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (const b of view) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function b64UrlToBytes(text: string): Uint8Array | null {
  if (!/^[-_A-Za-z0-9]+$/.test(text)) return null;
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
  try {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function hmacKey(secret: string, use: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [use]);
}

export async function sealSession(npub: string, secret: string, now = Date.now()): Promise<string> {
  const payload: Payload = { npub, exp: now + SESSION_TTL_MS };
  const body = bytesToB64Url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret, 'sign'), enc.encode(body));
  return `${body}.${bytesToB64Url(new Uint8Array(sig))}`;
}

export async function openSession(
  token: string,
  secret: string,
  now = Date.now(),
): Promise<{ npub: string } | null> {
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = b64UrlToBytes(token.slice(dot + 1));
  if (!sig) return null;
  const copy = new ArrayBuffer(sig.byteLength);
  new Uint8Array(copy).set(sig);
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret, 'verify'), copy, enc.encode(body));
  if (!ok) return null;
  const raw = b64UrlToBytes(body);
  if (!raw) return null;
  let payload: Payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(raw)) as Payload;
  } catch {
    return null;
  }
  if (!payload || typeof payload.npub !== 'string' || !isNpub(payload.npub)) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= now) return null;
  return { npub: payload.npub };
}

export function sessionCookie(token: string, maxAge = Math.floor(SESSION_TTL_MS / 1000)): string {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=${maxAge}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=0`;
}

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}
