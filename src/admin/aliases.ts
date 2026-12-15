/**
 * Alias book for tollbooth-dpyc.com, shared with the tollbooth-mail-filter Worker.
 *
 * KV namespace TOLLBOOTH_MAIL_ALIASES, key `aliases`. The Worker binds the same
 * namespace as ALIASES, lowercases the recipient, strips any +tag, and forwards
 * only when enabled === true and a destination is present. It caches the book
 * for 60 seconds.
 *
 * Unknown fields on the book and on each entry are kept. This module does not
 * seed KV.
 */
export const ALIAS_SCHEMA_VERSION = 1;
export const ALIASES_KEY = 'aliases';
export const MAX_ALIASES = 100;
/** The Worker caches the book for this long, so an edit is not instant. */
export const ALIAS_CACHE_MS = 60_000;
/** Role addresses other servers expect. The UI warns before disabling these. */
export const CAUTION_LOCALS = ['abuse', 'postmaster', 'dmarc'] as const;

export type AliasEntry = Record<string, unknown> & { local: string };

export type AliasBook = Record<string, unknown> & {
  version: typeof ALIAS_SCHEMA_VERSION;
  aliases: AliasEntry[];
};

export type AliasError = { error: string };

export interface AliasStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

const STORED_LOCAL = /^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$/;
const EMAIL =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

/**
 * Same rule as tollbooth-mail-filter `localPart`:
 * the mailbox before @, lowercased, with any +tag removed.
 * `Info+Foo@tollbooth-dpyc.com` is `info`.
 */
export function localPart(to: string): string {
  return String(to || '').split('@')[0].toLowerCase().split('+')[0];
}

/** A local part we are willing to store: the Worker's normalization, then a hostname label. */
export function canonicalLocal(raw: string): string | null {
  const local = localPart(raw);
  if (!STORED_LOCAL.test(local)) return null;
  if (local.includes('..')) return null;
  return local;
}

export function isEmailAddress(raw: string): boolean {
  const value = raw.trim();
  if (!value || value.length > 254) return false;
  return EMAIL.test(value);
}

/** Worker lookup: case-insensitive match on the stored local part. */
export function findAlias(config: { aliases?: unknown } | null | undefined, local: string): AliasEntry | null {
  const list = config && Array.isArray(config.aliases) ? config.aliases : [];
  const found = list.find(
    (row) =>
      !!row &&
      typeof row === 'object' &&
      typeof (row as { local?: unknown }).local === 'string' &&
      (row as { local: string }).local.toLowerCase() === local,
  );
  return (found as AliasEntry) ?? null;
}

/** The Worker's forward gate: enabled must be exactly true, and a destination must be set. */
export function aliasForwards(entry: { enabled?: unknown; destination?: unknown } | null | undefined): boolean {
  return !!entry && entry.enabled === true && typeof entry.destination === 'string' && entry.destination.length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function isAliasError(value: AliasBook | AliasError): value is AliasError {
  return 'error' in value && !('aliases' in value);
}

export function parseAliasBook(raw: unknown): AliasBook | AliasError {
  if (raw == null || raw === '') return { version: ALIAS_SCHEMA_VERSION, aliases: [] };
  let data: unknown = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return { error: 'Alias book is not JSON' };
    }
  }
  if (!isRecord(data)) return { error: 'Alias book must be an object' };
  if (data.version !== ALIAS_SCHEMA_VERSION) {
    return { error: `Alias book version must be ${ALIAS_SCHEMA_VERSION}` };
  }
  if (!Array.isArray(data.aliases)) return { error: 'Alias book needs an aliases array' };
  if (data.aliases.length > MAX_ALIASES) return { error: 'Alias book is too large' };
  const aliases: AliasEntry[] = [];
  for (const row of data.aliases) {
    if (!isRecord(row) || typeof row.local !== 'string') {
      return { error: 'Each alias needs a local part' };
    }
    aliases.push({ ...row, local: row.local });
  }
  return { ...data, version: ALIAS_SCHEMA_VERSION, aliases };
}

export async function readAliasBook(store: AliasStore): Promise<AliasBook | AliasError> {
  return parseAliasBook(await store.get(ALIASES_KEY));
}

async function writeBook(store: AliasStore, book: AliasBook): Promise<void> {
  await store.put(ALIASES_KEY, JSON.stringify(book));
}

function taken(aliases: AliasEntry[], local: string, except?: number): boolean {
  return aliases.some((row, index) => index !== except && localPart(row.local) === local);
}

export async function listAliases(store: AliasStore): Promise<AliasBook | AliasError> {
  return readAliasBook(store);
}

export async function addAlias(
  store: AliasStore,
  input: { local: string; destination: string },
  actor: string,
  now = new Date(),
): Promise<AliasBook | AliasError> {
  const local = canonicalLocal(input.local);
  if (!local) return { error: 'Local part must be a mailbox name, with no @ and no +tag' };
  if (!isEmailAddress(input.destination)) return { error: 'Destination must be an email address' };
  const current = await readAliasBook(store);
  if ('error' in current) return current;
  if (taken(current.aliases, local)) return { error: `${local} is already an alias` };
  const next: AliasBook = {
    ...current,
    version: ALIAS_SCHEMA_VERSION,
    aliases: [
      ...current.aliases,
      {
        local,
        destination: input.destination.trim(),
        enabled: true,
        updatedAt: now.toISOString(),
        updatedBy: actor,
      },
    ],
  };
  await writeBook(store, next);
  return next;
}

export async function updateAlias(
  store: AliasStore,
  localRaw: string,
  patch: { destination?: string; enabled?: boolean },
  actor: string,
  now = new Date(),
): Promise<AliasBook | AliasError> {
  const local = canonicalLocal(localRaw);
  if (!local) return { error: 'Local part must be a mailbox name, with no @ and no +tag' };
  if (patch.destination !== undefined && !isEmailAddress(patch.destination)) {
    return { error: 'Destination must be an email address' };
  }
  if (patch.enabled !== undefined && typeof patch.enabled !== 'boolean') {
    return { error: 'enabled must be true or false' };
  }
  const current = await readAliasBook(store);
  if ('error' in current) return current;
  const index = current.aliases.findIndex((row) => localPart(row.local) === local);
  if (index < 0) return { error: `${local} is not an alias` };
  if (taken(current.aliases, local, index)) return { error: `${local} is already an alias` };
  const aliases = current.aliases.slice();
  const prev = aliases[index];
  aliases[index] = {
    ...prev,
    local,
    destination: patch.destination !== undefined ? patch.destination.trim() : prev.destination,
    enabled: patch.enabled !== undefined ? patch.enabled : prev.enabled,
    updatedAt: now.toISOString(),
    updatedBy: actor,
  };
  const next: AliasBook = { ...current, version: ALIAS_SCHEMA_VERSION, aliases };
  await writeBook(store, next);
  return next;
}

export async function removeAlias(store: AliasStore, localRaw: string): Promise<AliasBook | AliasError> {
  const local = canonicalLocal(localRaw);
  if (!local) return { error: 'Local part must be a mailbox name, with no @ and no +tag' };
  const current = await readAliasBook(store);
  if ('error' in current) return current;
  if (!current.aliases.some((row) => localPart(row.local) === local)) {
    return { error: `${local} is not an alias` };
  }
  const next: AliasBook = {
    ...current,
    version: ALIAS_SCHEMA_VERSION,
    aliases: current.aliases.filter((row) => localPart(row.local) !== local),
  };
  await writeBook(store, next);
  return next;
}
