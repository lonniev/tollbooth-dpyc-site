/**
 * Admin HTTP handlers. Pages Functions are thin wrappers around these so the
 * tests can call them with a fake KV and no Cloudflare runtime.
 */
import { isNpub } from '@tollbooth-dpyc/web';
import { npubOnAllowList } from './allow.ts';
import {
  addAlias,
  aliasForwards,
  findAlias,
  isAliasError,
  isEmailAddress,
  listAliases,
  localPart,
  removeAlias,
  updateAlias,
  type AliasStore,
} from './aliases.ts';
import { destinationVerified, fetchRoutingAddresses, type RoutingDirectory } from './destinations.ts';
import { confirmAuthorityProof } from './proof.ts';
import { ADMIN_SETTINGS } from './registry.ts';
import {
  clearSessionCookie,
  openSession,
  readCookie,
  sealSession,
  sessionCookie,
  SESSION_COOKIE,
} from './session.ts';

export type AdminEnv = {
  TOLLBOOTH_MAIL_ALIASES: AliasStore;
  ADMIN_NPUBS?: string;
  ADMIN_SESSION_SECRET?: string;
  /** Email Routing Addresses Read. Absent means destination writes fail closed. */
  CF_EMAIL_ROUTING_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
};

export type HandlerDeps = {
  fetchImpl?: (input: string, init?: RequestInit) => Promise<Response>;
};

function json(status: number, body: unknown, extra?: HeadersInit): Response {
  const headers = new Headers(extra);
  headers.set('content-type', 'application/json; charset=utf-8');
  headers.set('cache-control', 'no-store');
  return new Response(JSON.stringify(body), { status, headers });
}

function log(event: string, fields: Record<string, string>): void {
  console.log(JSON.stringify({ event, ...fields }));
}

export async function requireSession(
  request: Request,
  env: AdminEnv,
): Promise<{ npub: string } | Response> {
  if (!env.ADMIN_SESSION_SECRET) {
    return json(503, { error: 'ADMIN_SESSION_SECRET is not set' });
  }
  const token = readCookie(request.headers.get('cookie'), SESSION_COOKIE);
  if (!token) return json(401, { error: 'Sign in required' });
  const opened = await openSession(token, env.ADMIN_SESSION_SECRET);
  if (!opened) return json(401, { error: 'Session expired or invalid' });
  return opened;
}

function presentedProof(authorization: string | null): string | null {
  if (!authorization) return null;
  const value = authorization.trim();
  if (/^Bearer\s+anonymous$/i.test(value)) return null;
  if (/^Bearer\s+\S+$/i.test(value) || /^Nostr\s+\S+$/i.test(value)) return value;
  return null;
}

/** Issue the admin cookie only after the Authority says this Authorization proves the npub. */
export async function issueSession(request: Request, env: AdminEnv, deps?: HandlerDeps): Promise<Response> {
  if (!env.ADMIN_SESSION_SECRET) return json(503, { error: 'ADMIN_SESSION_SECRET is not set' });
  if (!env.ADMIN_NPUBS?.trim()) return json(503, { error: 'ADMIN_NPUBS is not set' });
  const body = await request.text();
  if (body.includes('nsec1')) return json(400, { error: 'Do not send a secret key' });
  let parsed: { npub?: unknown };
  try {
    parsed = JSON.parse(body) as { npub?: unknown };
  } catch {
    return json(400, { error: 'Body must be JSON' });
  }
  if (typeof parsed.npub !== 'string' || !isNpub(parsed.npub)) return json(400, { error: 'Missing npub' });
  const authorization = presentedProof(request.headers.get('authorization'));
  if (!authorization) return json(401, { error: 'Sign in through the Tollbooth Authority' });
  // Borrowed Authority check: status "valid" means that MCP holds the proof.
  // See src/admin/proof.ts. This is not a second sign-in scheme.
  const proof = await confirmAuthorityProof(parsed.npub, authorization, deps?.fetchImpl);
  if ('error' in proof) {
    log('admin_session', { result: 'upstream' });
    return json(503, proof);
  }
  if (proof.status !== 'valid') {
    log('admin_session', { result: proof.status });
    return json(401, { error: 'The Tollbooth Authority does not hold this npub on this connection' });
  }
  if (!npubOnAllowList(parsed.npub, env.ADMIN_NPUBS)) {
    log('admin_session', { result: 'npub_refused' });
    return json(403, { error: 'This npub is not an admin' });
  }
  const token = await sealSession(parsed.npub, env.ADMIN_SESSION_SECRET);
  log('admin_session', { result: 'ok' });
  return json(200, { ok: true, npub: parsed.npub }, { 'set-cookie': sessionCookie(token) });
}

export async function handleSession(request: Request, env: AdminEnv, deps?: HandlerDeps): Promise<Response> {
  if (request.method === 'DELETE') {
    return json(200, { ok: true }, { 'set-cookie': clearSessionCookie() });
  }
  if (request.method === 'POST') return issueSession(request, env, deps);
  const session = await requireSession(request, env);
  if (session instanceof Response) return session;
  return json(200, { npub: session.npub });
}

export async function handleSettings(request: Request, env: AdminEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (session instanceof Response) return session;
  return json(200, { settings: ADMIN_SETTINGS });
}

async function routingDirectory(env: AdminEnv, deps?: HandlerDeps): Promise<RoutingDirectory | Response> {
  const listed = await fetchRoutingAddresses({
    token: env.CF_EMAIL_ROUTING_TOKEN,
    accountId: env.CF_ACCOUNT_ID,
    fetchImpl: deps?.fetchImpl,
  });
  if ('error' in listed) return json(503, listed);
  return listed;
}

async function requireVerified(
  env: AdminEnv,
  email: string,
  deps?: HandlerDeps,
): Promise<Response | null> {
  const listed = await routingDirectory(env, deps);
  if (listed instanceof Response) return listed;
  if (!destinationVerified(listed, email)) {
    return json(400, { error: 'Destination is not a verified Email Routing address' });
  }
  return null;
}

async function readJson(request: Request): Promise<Record<string, unknown> | Response> {
  try {
    const data = (await request.json()) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return json(400, { error: 'Body must be a JSON object' });
    }
    return data as Record<string, unknown>;
  } catch {
    return json(400, { error: 'Body must be JSON' });
  }
}

export async function handleDestinations(
  request: Request,
  env: AdminEnv,
  deps?: HandlerDeps,
): Promise<Response> {
  const session = await requireSession(request, env);
  if (session instanceof Response) return session;
  const listed = await routingDirectory(env, deps);
  if (listed instanceof Response) return listed;
  return json(200, listed);
}

export async function handleAliases(request: Request, env: AdminEnv, deps?: HandlerDeps): Promise<Response> {
  const session = await requireSession(request, env);
  if (session instanceof Response) return session;
  const store = env.TOLLBOOTH_MAIL_ALIASES;

  if (request.method === 'GET') {
    const book = await listAliases(store);
    if (isAliasError(book)) return json(500, book);
    return json(200, book);
  }

  const body = await readJson(request);
  if (body instanceof Response) return body;
  const local = typeof body.local === 'string' ? body.local : '';

  if (request.method === 'POST') {
    const destination = typeof body.destination === 'string' ? body.destination : '';
    if (!isEmailAddress(destination)) return json(400, { error: 'Destination must be an email address' });
    const refused = await requireVerified(env, destination, deps);
    if (refused) return refused;
    const book = await addAlias(store, { local, destination }, session.npub);
    if (isAliasError(book)) {
      const status = book.error.includes('already') ? 409 : 400;
      return json(status, book);
    }
    log('admin_alias', { action: 'add', local: local.trim().toLowerCase() });
    return json(201, book);
  }

  if (request.method === 'PATCH') {
    const patch: { destination?: string; enabled?: boolean } = {};
    if (typeof body.destination === 'string') patch.destination = body.destination;
    if (typeof body.enabled === 'boolean') patch.enabled = body.enabled;
    if (patch.destination) {
      if (!isEmailAddress(patch.destination)) return json(400, { error: 'Destination must be an email address' });
      const refused = await requireVerified(env, patch.destination, deps);
      if (refused) return refused;
    } else if (patch.enabled === true) {
      const book = await listAliases(store);
      if (isAliasError(book)) return json(500, book);
      const current = findAlias(book, localPart(local));
      const destination = typeof current?.destination === 'string' ? current.destination : '';
      if (!aliasForwards({ enabled: true, destination })) {
        return json(400, { error: 'This alias has no destination to enable' });
      }
      const refused = await requireVerified(env, destination, deps);
      if (refused) return refused;
    }
    const book = await updateAlias(store, local, patch, session.npub);
    if (isAliasError(book)) {
      const status = book.error.includes('not an alias') ? 404 : 400;
      return json(status, book);
    }
    log('admin_alias', { action: 'update', local: local.trim().toLowerCase() });
    return json(200, book);
  }

  if (request.method === 'DELETE') {
    const book = await removeAlias(store, local);
    if (isAliasError(book)) {
      const status = book.error.includes('not an alias') ? 404 : 400;
      return json(status, book);
    }
    log('admin_alias', { action: 'remove', local: local.trim().toLowerCase() });
    return json(200, book);
  }

  return json(405, { error: 'Method not allowed' });
}
