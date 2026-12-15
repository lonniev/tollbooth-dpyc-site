// Deliberate, scoped exception. tollbooth-dpyc.com has no MCP of its own, so
// /admin borrows the Tollbooth Authority only to request an npub proof and to
// check its status. Other Tollbooth front ends must talk to their own
// operator's MCP, not borrow this one. If this site gets its own MCP, point
// the proxy below at that URL.
//
// The proxy is not a general door. Handshake traffic goes through. A
// tools/call is forwarded only for the three proof tools NpubGate uses.
import { makeMcpProxy } from '@tollbooth-dpyc/web/pages-proxy';

export const AUTHORITY_MCP = 'https://tollbooth-authority.fastmcp.app/mcp';

/** Tool names the admin gate calls. The slug `authority` is the prefix. */
export const PROOF_TOOLS = new Set([
  'authority_request_npub_proof',
  'authority_receive_npub_proof',
  'authority_check_proof_status',
]);

/**
 * True when a POST body is the MCP handshake or one of the three proof tools.
 * Anything else, including tools/list and every other tools/call, is refused.
 * The page names its tools from the configured slug, so it does not list them.
 */
export function proofProxyAllows(body) {
  let msg;
  try {
    msg = JSON.parse(body);
  } catch {
    return false;
  }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return false;
  const method = msg.method;
  if (method === 'initialize' || method === 'ping') return true;
  if (typeof method === 'string' && method.startsWith('notifications/')) return true;
  if (method !== 'tools/call') return false;
  const name = msg.params && msg.params.name;
  return typeof name === 'string' && PROOF_TOOLS.has(name);
}

function refused() {
  return new Response(JSON.stringify({ error: 'This proxy only relays the admin npub proof' }), {
    status: 403,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

export function adminMcpProxy(fetchImpl) {
  const proxy = makeMcpProxy(AUTHORITY_MCP, fetchImpl);
  return async function onRequest(context) {
    const req = context.request;
    if (req.method !== 'POST') return proxy(context);
    const body = await req.text();
    if (!proofProxyAllows(body)) return refused();
    return proxy({ request: new Request(req, { body }) });
  };
}

export const onRequest = adminMcpProxy();
