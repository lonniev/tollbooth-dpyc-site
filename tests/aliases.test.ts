import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  addAlias,
  aliasForwards,
  canonicalLocal,
  CAUTION_LOCALS,
  findAlias,
  localPart,
  parseAliasBook,
  updateAlias,
} from '../src/admin/aliases.ts';

const memory = () => {
  const map = new Map();
  return {
    map,
    async get(key) {
      return map.get(key) ?? null;
    },
    async put(key, value) {
      map.set(key, value);
    },
  };
};

test('localPart matches the mail worker', () => {
  assert.equal(localPart('Info+Foo@tollbooth-dpyc.com'), 'info');
  assert.equal(localPart('Sales+west'), 'sales');
  assert.equal(canonicalLocal('Sales+west'), 'sales');
  assert.equal(canonicalLocal('+tag'), null);
});

test('worker alias cases: unknown, disabled, missing destination, mixed case', () => {
  const cfg = {
    version: 1,
    aliases: [
      { local: 'info', destination: 'lonniev@gmail.com', enabled: true },
      { local: 'off', destination: 'lonniev@gmail.com', enabled: false },
      { local: 'nodest', enabled: true },
      { local: 'Mixed', destination: 'lonniev@gmail.com', enabled: true },
    ],
  };
  assert.equal(aliasForwards(findAlias(cfg, 'info')), true);
  assert.equal(findAlias(cfg, 'admin'), null);
  assert.equal(aliasForwards(findAlias(cfg, 'off')), false);
  assert.equal(aliasForwards(findAlias(cfg, 'nodest')), false);
  assert.equal(aliasForwards(findAlias(cfg, 'mixed')), true);
  for (const role of ['legal', 'abuse', 'postmaster', 'dmarc']) {
    assert.ok(CAUTION_LOCALS.includes(role) || role === 'legal');
  }
});

test('writes store a lowercase local with no +tag and reject duplicates', async () => {
  const store = memory();
  const added = await addAlias(store, { local: 'Sales+west', destination: 'lonniev@gmail.com' }, 'npub1example');
  assert.ok(!('error' in added));
  assert.equal(added.aliases[0].local, 'sales');
  assert.equal(added.aliases[0].updatedBy, 'npub1example');
  const again = await addAlias(store, { local: 'SALES', destination: 'lonniev@gmail.com' }, 'npub1example');
  assert.equal(again.error, 'sales is already an alias');
});

test('round trip keeps unknown fields and untouched entries', async () => {
  const store = memory();
  store.map.set(
    'aliases',
    JSON.stringify({
      version: 1,
      note: 'keep me',
      aliases: [
        { local: 'info', destination: 'lonniev@gmail.com', enabled: true, updatedBy: 'setup', updatedAt: '2026-12-15T16:33:09.616Z', extra: true },
        { local: 'dmarc', destination: 'lonniev@gmail.com', enabled: true, updatedBy: 'setup', updatedAt: '2026-12-15T16:33:09.616Z' },
      ],
    }),
  );
  const next = await updateAlias(store, 'info', { enabled: false }, 'npub1admin');
  assert.ok(!('error' in next));
  assert.equal(next.note, 'keep me');
  assert.equal(next.aliases[0].extra, true);
  assert.equal(next.aliases[0].updatedBy, 'npub1admin');
  assert.equal(next.aliases[0].enabled, false);
  assert.equal(next.aliases[1].updatedBy, 'setup');
  const raw = JSON.parse(store.map.get('aliases'));
  assert.equal(raw.note, 'keep me');
  assert.equal(raw.aliases[0].extra, true);
});

test('example book parses', () => {
  const book = parseAliasBook(readFileSync('docs/examples/mail-aliases.json', 'utf8'));
  assert.ok(!('error' in book));
  assert.equal(book.aliases.length, 13);
  assert.ok(book.aliases.some((row) => row.local === 'dmarc' && row.enabled === true));
});
