import assert from 'node:assert/strict';
import { generateSecretKey, getPublicKey, nip19 } from 'nostr-tools';
import test from 'node:test';
import { signRequest } from '@tollbooth-dpyc/web';
import { destinationVerified, fetchRoutingAddresses } from '../src/admin/destinations.ts';
import { handleAliases, handleSession, requireSession } from '../src/admin/handlers.ts';
import { AUTHORITY_MCP, proofCallBody, proofStatusFromMcp } from '../src/admin/proof.ts';

function memory() {
  const map = new Map();
  return {
    async get(key) {
      return map.get(key) ?? null;
    },
    async put(key, value) {
      map.set(key, value);
    },
  };
}

function identity() {
  const secret = generateSecretKey();
  const pubkey = getPublicKey(secret);
  return { secret, npub: nip19.npubEncode(pubkey) };
}

function routingFetch(addresses) {
  return async () =>
    new Response(
      JSON.stringify({
        success: true,
        result: addresses,
        result_info: { total_pages: 1 },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
}

function proofFetch(status, assertCall) {
  const payload = {
    success: true,
    status,
    expires_in_seconds: status === 'valid' ? 7200 : 0,
    message: status === 'valid' ? 'held' : 'not held',
  };
  const sse = `event: message\ndata: ${JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    result: {
      structuredContent: payload,
      content: [{ type: 'text', text: JSON.stringify(payload) }],
      isError: false,
    },
  })}\n\n`;
  return async (url, init) => {
    assert.equal(url, AUTHORITY_MCP);
    const headers = init?.headers ?? {};
    const body = typeof init?.body === 'string' ? init.body : '';
    assertCall?.({ url, authorization: headers.authorization, body });
    return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
}

function sessionRequest(npub, authorization = 'Bearer holder-token') {
  return new Request('https://tollbooth-dpyc.com/api/admin/session', {
    method: 'POST',
    headers: { authorization, 'content-type': 'application/json' },
    body: JSON.stringify({ npub }),
  });
}

test('verified and pending addresses, and a missing token fails closed', async () => {
  const fetchImpl = routingFetch([
    { email: 'lonniev@gmail.com', verified: '2026-01-01T00:00:00.000Z' },
    { email: 'lonniev+sales@gmail.com', verified: null },
  ]);
  const listed = await fetchRoutingAddresses({ token: 'token', fetchImpl });
  assert.ok(!('error' in listed));
  assert.deepEqual(listed.verified.map((row) => row.email), ['lonniev@gmail.com']);
  assert.deepEqual(listed.pending.map((row) => row.email), ['lonniev+sales@gmail.com']);
  assert.equal(destinationVerified(listed, 'Lonniev@gmail.com'), true);
  const closed = await fetchRoutingAddresses({ token: '' });
  assert.match(closed.error, /CF_EMAIL_ROUTING_TOKEN/);
});

test('Authority proof: valid allow-listed npub, refusal, and a secret key is refused', async () => {
  const admin = identity();
  const stranger = identity();
  const env = {
    TOLLBOOTH_MAIL_ALIASES: memory(),
    ADMIN_NPUBS: admin.npub,
    ADMIN_SESSION_SECRET: 'test-secret',
  };

  const leaked = await handleSession(
    new Request('https://tollbooth-dpyc.com/api/admin/session', {
      method: 'POST',
      headers: { authorization: 'Bearer holder-token' },
      body: '{"npub":"npub1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq","note":"nsec1shouldnotbesent"}',
    }),
    env,
    { fetchImpl: proofFetch('valid') },
  );
  assert.equal(leaked.status, 400);
  assert.match((await leaked.json()).error, /secret key/);

  let seen = { authorization: '', body: '' };
  const ok = await handleSession(sessionRequest(admin.npub), env, {
    fetchImpl: proofFetch('valid', (call) => {
      seen = call;
    }),
  });
  assert.equal(ok.status, 200);
  assert.equal(seen.authorization, 'Bearer holder-token');
  assert.equal(seen.body, proofCallBody(admin.npub));
  assert.equal(JSON.parse(seen.body).params.name, 'authority_check_proof_status');
  const cookie = ok.headers.get('set-cookie') ?? '';
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Strict/);
  const session = await requireSession(new Request('https://tollbooth-dpyc.com/api/admin/aliases', { headers: { cookie } }), env);
  assert.equal(session.npub, admin.npub);

  const refused = await handleSession(sessionRequest(stranger.npub), env, { fetchImpl: proofFetch('valid') });
  assert.equal(refused.status, 403);
  assert.equal(refused.headers.get('set-cookie'), null);
  assert.match((await refused.json()).error, /not an admin/);

  for (const status of ['not_held', 'expired', 'invalid', 'revoked']) {
    const denied = await handleSession(sessionRequest(admin.npub), env, { fetchImpl: proofFetch(status) });
    assert.equal(denied.status, 401, status);
    assert.equal(denied.headers.get('set-cookie'), null);
  }

  const anonymous = await handleSession(sessionRequest(admin.npub, 'Bearer anonymous'), env, {
    fetchImpl: proofFetch('valid'),
  });
  assert.equal(anonymous.status, 401);

  const down = await handleSession(sessionRequest(admin.npub), env, {
    fetchImpl: async () => new Response('nope', { status: 502 }),
  });
  assert.equal(down.status, 503);

  const unset = await handleSession(sessionRequest(admin.npub), { ...env, ADMIN_NPUBS: '' }, {
    fetchImpl: proofFetch('valid'),
  });
  assert.equal(unset.status, 503);
});

test('a library-signed proof is forwarded to the Authority and not accepted on its own', async () => {
  const admin = identity();
  const env = {
    TOLLBOOTH_MAIL_ALIASES: memory(),
    ADMIN_NPUBS: admin.npub,
    ADMIN_SESSION_SECRET: 'test-secret',
  };
  const authorization = await signRequest('POST', AUTHORITY_MCP, proofCallBody(admin.npub), admin.secret);
  let forwarded = '';
  const ok = await handleSession(sessionRequest(admin.npub, authorization), env, {
    fetchImpl: proofFetch('valid', (call) => {
      forwarded = call.authorization;
      assert.equal(call.body, proofCallBody(admin.npub));
    }),
  });
  assert.equal(ok.status, 200);
  assert.equal(forwarded, authorization);

  const heldElsewhere = await handleSession(sessionRequest(admin.npub, authorization), env, {
    fetchImpl: proofFetch('not_held'),
  });
  assert.equal(heldElsewhere.status, 401);
});

test('proof status is read from SSE and from a JSON body', () => {
  const payload = { success: true, status: 'valid', expires_in_seconds: 10 };
  const sse = `event: message\ndata: ${JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    result: { structuredContent: payload, isError: false },
  })}\n`;
  assert.equal(proofStatusFromMcp(sse), 'valid');
  assert.equal(
    proofStatusFromMcp(JSON.stringify({ result: { content: [{ text: JSON.stringify({ status: 'not_held' }) }] } })),
    'not_held',
  );
  assert.equal(proofStatusFromMcp('not json'), null);
});

test('alias API is session gated and rejects unverified destinations', async () => {
  const admin = identity();
  const store = memory();
  const env = {
    TOLLBOOTH_MAIL_ALIASES: store,
    ADMIN_NPUBS: admin.npub,
    ADMIN_SESSION_SECRET: 'test-secret',
    CF_EMAIL_ROUTING_TOKEN: 'token',
    CF_ACCOUNT_ID: '858dd671dd36a5d62ddb03c1f305c64c',
  };
  const deps = {
    fetchImpl: routingFetch([
      { email: 'lonniev@gmail.com', verified: '2026-01-01T00:00:00.000Z' },
      { email: 'lonniev+press@gmail.com', verified: null, status: 'pending' },
    ]),
  };
  const open = await handleAliases(new Request('https://tollbooth-dpyc.com/api/admin/aliases'), env, deps);
  assert.equal(open.status, 401);

  const signed = await handleSession(sessionRequest(admin.npub), env, { fetchImpl: proofFetch('valid') });
  const cookie = signed.headers.get('set-cookie');
  const authed = (method, payload) =>
    handleAliases(
      new Request('https://tollbooth-dpyc.com/api/admin/aliases', {
        method,
        headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }),
      env,
      deps,
    );

  const pending = await authed('POST', { local: 'news', destination: 'lonniev+press@gmail.com' });
  assert.equal(pending.status, 400);
  const created = await authed('POST', { local: 'News+desk', destination: 'lonniev@gmail.com' });
  assert.equal(created.status, 201);
  const book = await created.json();
  assert.equal(book.aliases[0].local, 'news');
  assert.equal(book.aliases[0].updatedBy, admin.npub);

  const blocked = { ...env, CF_EMAIL_ROUTING_TOKEN: '' };
  const closed = await handleAliases(
    new Request('https://tollbooth-dpyc.com/api/admin/aliases', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ local: 'other', destination: 'lonniev@gmail.com' }),
    }),
    blocked,
    deps,
  );
  assert.equal(closed.status, 503);
  assert.match((await closed.json()).error, /CF_EMAIL_ROUTING_TOKEN/);
});
