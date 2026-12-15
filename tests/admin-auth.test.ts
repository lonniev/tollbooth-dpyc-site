import assert from 'node:assert/strict';
import { generateSecretKey, getPublicKey, nip19 } from 'nostr-tools';
import test from 'node:test';
import { signRequest } from '@tollbooth-dpyc/web';
import { destinationVerified, fetchRoutingAddresses } from '../src/admin/destinations.ts';
import { handleAliases, handleChallenge, handleVerify, requireSession } from '../src/admin/handlers.ts';
import { signBrief } from '../src/admin/signBrief.ts';

const URL = 'https://tollbooth-dpyc.com/api/admin/verify';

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

test('nak brief matches the signed request, and a secret key is refused', async () => {
  const env = {
    TOLLBOOTH_MAIL_ALIASES: memory(),
    ADMIN_NPUBS: 'npub1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
    ADMIN_SESSION_SECRET: 'test-secret',
  };
  const leaked = await handleVerify(
    new Request(URL, { method: 'POST', body: '{"challenge":"x","note":"nsec1shouldnotbesent"}' }),
    env,
  );
  assert.equal(leaked.status, 400);
  assert.match((await leaked.json()).error, /secret key/);

  const admin = identity();
  env.ADMIN_NPUBS = admin.npub;
  const issued = await (await handleChallenge(new Request('https://tollbooth-dpyc.com/api/admin/challenge'), env)).json();
  const brief = await signBrief('https://tollbooth-dpyc.com', issued.challenge);
  assert.match(brief.command, /^nak event -k 27235 /);
  assert.match(brief.command, new RegExp(brief.payload));
  const authorization = await signRequest('POST', brief.url, brief.body, admin.secret);
  const ok = await handleVerify(
    new Request(brief.url, { method: 'POST', headers: { authorization }, body: brief.body }),
    env,
  );
  assert.equal(ok.status, 200);
});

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

test('challenge verify: valid signature, wrong npub, expired, replayed', async () => {
  const admin = identity();
  const stranger = identity();
  const env = {
    TOLLBOOTH_MAIL_ALIASES: memory(),
    ADMIN_NPUBS: admin.npub,
    ADMIN_SESSION_SECRET: 'test-secret',
  };
  const issued = await handleChallenge(new Request('https://tollbooth-dpyc.com/api/admin/challenge'), env);
  const { challenge } = await issued.json();

  async function verify(secret, nonce) {
    const body = JSON.stringify({ challenge: nonce });
    const authorization = await signRequest('POST', URL, body, secret);
    return handleVerify(new Request(URL, { method: 'POST', headers: { authorization }, body }), env);
  }

  const ok = await verify(admin.secret, challenge);
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie') ?? '';
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Strict/);
  const session = await requireSession(new Request('https://tollbooth-dpyc.com/api/admin/aliases', { headers: { cookie } }), env);
  assert.equal(session.npub, admin.npub);

  const fresh = await (await handleChallenge(new Request('https://tollbooth-dpyc.com/api/admin/challenge'), env)).json();
  const refused = await verify(stranger.secret, fresh.challenge);
  assert.equal(refused.status, 403);

  const stale = await (await handleChallenge(new Request('https://tollbooth-dpyc.com/api/admin/challenge'), env)).json();
  const recordKey = `challenge:${stale.challenge}`;
  const stored = JSON.parse(await env.TOLLBOOTH_MAIL_ALIASES.get(recordKey));
  stored.expiresAt = '2020-01-01T00:00:00.000Z';
  await env.TOLLBOOTH_MAIL_ALIASES.put(recordKey, JSON.stringify(stored));
  const expired = await verify(admin.secret, stale.challenge);
  assert.equal(expired.status, 401);
  assert.match((await expired.json()).error, /expired/i);

  const once = await (await handleChallenge(new Request('https://tollbooth-dpyc.com/api/admin/challenge'), env)).json();
  assert.equal((await verify(admin.secret, once.challenge)).status, 200);
  const replay = await verify(admin.secret, once.challenge);
  assert.equal(replay.status, 401);
  assert.match((await replay.json()).error, /replayed/i);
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

  const issued = await (await handleChallenge(new Request('https://tollbooth-dpyc.com/api/admin/challenge'), env)).json();
  const body = JSON.stringify({ challenge: issued.challenge });
  const signed = await handleVerify(
    new Request(URL, { method: 'POST', headers: { authorization: await signRequest('POST', URL, body, admin.secret) }, body }),
    env,
  );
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
