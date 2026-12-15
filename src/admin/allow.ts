import { isNpub, npubToHex } from '@tollbooth-dpyc/web';

/** True when `npub` is an exact npub and its key is listed in ADMIN_NPUBS. */
export function npubOnAllowList(npub: string, adminNpubs: string | undefined): boolean {
  if (!adminNpubs?.trim() || !isNpub(npub)) return false;
  return npubAllowed(npubToHex(npub), adminNpubs);
}

/** ADMIN_NPUBS is a comma-separated list. Empty and malformed entries are ignored. */
export function npubAllowed(pubkeyHex: string, adminNpubs: string): boolean {
  const want = pubkeyHex.toLowerCase();
  for (const part of adminNpubs.split(',')) {
    const npub = part.trim();
    if (!npub || !isNpub(npub)) continue;
    if (npubToHex(npub).toLowerCase() === want) return true;
  }
  return false;
}
