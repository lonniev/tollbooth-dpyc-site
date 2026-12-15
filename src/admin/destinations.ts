/**
 * Verified destinations come from Email Routing, not from a list in this repo.
 * A forward to anything else fails in the mail Worker.
 *
 * GET /accounts/{account_id}/email/routing/addresses
 * Authorization: Bearer $CF_EMAIL_ROUTING_TOKEN
 * The token needs Email Routing Addresses Read and nothing else.
 */
export const CF_ACCOUNT_ID = '858dd671dd36a5d62ddb03c1f305c64c';

export type RoutingAddress = { email: string; verified: boolean };

export type RoutingDirectory = { verified: RoutingAddress[]; pending: RoutingAddress[] };

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

function verifiedFlag(row: Record<string, unknown>): boolean {
  if (row.status === 'verified') return true;
  if (row.status === 'pending') return false;
  return typeof row.verified === 'string' && row.verified.length > 0;
}

export async function fetchRoutingAddresses(opts: {
  token: string | undefined;
  accountId?: string;
  fetchImpl?: FetchLike;
}): Promise<RoutingDirectory | { error: string }> {
  const token = opts.token?.trim();
  if (!token) {
    return {
      error:
        'CF_EMAIL_ROUTING_TOKEN is not set. Destination changes are blocked until an Email Routing read token is configured.',
    };
  }
  const accountId = opts.accountId?.trim() || CF_ACCOUNT_ID;
  const fetchImpl = opts.fetchImpl ?? fetch;
  const addresses: RoutingAddress[] = [];
  let page = 1;
  for (;;) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/email/routing/addresses?page=${page}&per_page=50`;
    let response: Response;
    try {
      response = await fetchImpl(url, { headers: { authorization: `Bearer ${token}` } });
    } catch {
      return { error: 'Email Routing could not be reached. Destination changes are blocked.' };
    }
    if (response.status === 401 || response.status === 403) {
      return { error: 'Email Routing refused the token. Destination changes are blocked.' };
    }
    if (!response.ok) {
      return { error: `Email Routing returned ${response.status}. Destination changes are blocked.` };
    }
    let body: { success?: boolean; result?: unknown; result_info?: { total_pages?: number } };
    try {
      body = (await response.json()) as typeof body;
    } catch {
      return { error: 'Email Routing returned an unreadable list. Destination changes are blocked.' };
    }
    if (body.success === false || !Array.isArray(body.result)) {
      return { error: 'Email Routing returned no address list. Destination changes are blocked.' };
    }
    for (const row of body.result) {
      if (!row || typeof row !== 'object') continue;
      const record = row as Record<string, unknown>;
      const email = typeof record.email === 'string' ? record.email.trim() : '';
      if (!email) continue;
      addresses.push({ email, verified: verifiedFlag(record) });
    }
    const pages = body.result_info?.total_pages ?? 1;
    if (page >= pages) break;
    page += 1;
    if (page > 20) break;
  }
  return {
    verified: addresses.filter((row) => row.verified),
    pending: addresses.filter((row) => !row.verified),
  };
}

export function destinationVerified(directory: RoutingDirectory, email: string): boolean {
  const want = email.trim().toLowerCase();
  return directory.verified.some((row) => row.email.toLowerCase() === want);
}
