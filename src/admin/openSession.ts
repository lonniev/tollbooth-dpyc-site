/**
 * After `NpubGate` finishes, ask this site for an admin cookie.
 *
 * The gate has already proved the npub to the Tollbooth Authority, the same
 * way every other front end does (`checkProofStatus` over `/mcp`). The cookie
 * is only for the Pages functions that edit aliases. It is issued when the
 * Authority, asked again with the same Authorization the library uses, says
 * the proof is valid and the npub is on ADMIN_NPUBS.
 */
import {
  checkProofStatus,
  getSessionNsecBytes,
  getStoredNpub,
  hasSessionNsec,
  sessionNsecNpub,
  signRequest,
} from '@tollbooth-dpyc/web';
import { holderBearer } from '@tollbooth-dpyc/web/dist/holder.js';
import { AUTHORITY_MCP, proofCallBody } from './proof.ts';

/** Bearer when this tab is a holder; otherwise the library's signature over the Authority call. */
export async function authorizationForProof(npub: string): Promise<string> {
  if (hasSessionNsec() && sessionNsecNpub() === npub) {
    return signRequest('POST', AUTHORITY_MCP, proofCallBody(npub), getSessionNsecBytes());
  }
  const bearer = await holderBearer();
  if (bearer) return `Bearer ${bearer}`;
  throw new Error('This connection has not proved that npub');
}

export async function openAdminSession(): Promise<string> {
  const npub = getStoredNpub();
  if (!npub) throw new Error('Sign in did not keep an npub');
  const seen = await checkProofStatus(npub);
  if (seen.status !== 'valid') {
    throw new Error(seen.error || 'The Tollbooth Authority does not hold this npub on this connection');
  }
  const response = await fetch('/api/admin/session', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      authorization: await authorizationForProof(npub),
      'content-type': 'application/json',
    },
    body: JSON.stringify({ npub }),
  });
  const result = (await response.json()) as { npub?: string; error?: string };
  if (!response.ok || !result.npub) throw new Error(result.error || 'Sign-in refused');
  return result.npub;
}
