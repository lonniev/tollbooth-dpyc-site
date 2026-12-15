/**
 * Deliberate, scoped exception. tollbooth-dpyc.com has no MCP of its own, so
 * the admin session asks the Tollbooth Authority's `authority_check_proof_status`
 * whether this connection proved the npub. That is the only Authority tool
 * this server calls. Other Tollbooth front ends must not borrow another
 * operator's MCP this way. If this site gets its own MCP, point AUTHORITY_MCP
 * at it.
 *
 * The Authority registers the fleet's proof tools
 * (`register_standard_tools(mcp, "authority", …)` in
 * lonniev/tollbooth-authority `src/tollbooth_authority/server.py`).
 * The Oracle does not, so it is not asked.
 */
export const AUTHORITY_ORIGIN = 'https://tollbooth-authority.fastmcp.app';
export const AUTHORITY_MCP = `${AUTHORITY_ORIGIN}/mcp`;
export const PROOF_TOOL = 'authority_check_proof_status';

/** The JSON-RPC body both the browser and the Pages function send. A signed request covers these exact bytes. */
export function proofCallBody(npub: string): string {
  return JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: PROOF_TOOL,
      arguments: { patron_npub: npub },
    },
  });
}

/** Status from a Streamable HTTP answer, SSE or a single JSON object. */
export function proofStatusFromMcp(text: string): string | null {
  const line = text.split('\n').find((row) => row.startsWith('data:'));
  const raw = (line ? line.slice(5).trim() : text.trim()) || '';
  if (!raw) return null;
  try {
    const msg = JSON.parse(raw) as {
      result?: {
        isError?: boolean;
        structuredContent?: { status?: unknown };
        content?: { text?: string }[];
      };
    };
    if (msg.result?.isError) return null;
    const structured = msg.result?.structuredContent?.status;
    if (typeof structured === 'string' && structured) return structured;
    const inner = msg.result?.content?.[0]?.text;
    if (typeof inner === 'string') {
      const parsed = JSON.parse(inner) as { status?: unknown };
      if (typeof parsed.status === 'string' && parsed.status) return parsed.status;
    }
  } catch {
    return null;
  }
  return null;
}

export type ProofAnswer = { status: string } | { error: string };

export async function confirmAuthorityProof(
  npub: string,
  authorization: string,
  fetchImpl: (input: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<ProofAnswer> {
  let response: Response;
  try {
    response = await fetchImpl(AUTHORITY_MCP, {
      method: 'POST',
      headers: {
        authorization,
        accept: 'application/json, text/event-stream',
        'content-type': 'application/json',
      },
      body: proofCallBody(npub),
    });
  } catch {
    return { error: 'The Tollbooth Authority did not answer the proof check' };
  }
  if (!response.ok) return { error: 'The Tollbooth Authority did not answer the proof check' };
  const status = proofStatusFromMcp(await response.text());
  if (!status) return { error: 'The Tollbooth Authority did not answer the proof check' };
  return { status };
}
