import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isNpub } from '@tollbooth-dpyc/web';

function readJsonc(path) {
  const raw = readFileSync(new URL(path, import.meta.url), 'utf8');
  const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  return JSON.parse(stripped);
}

test('wrangler.jsonc sets ADMIN_NPUBS for production and preview', () => {
  const config = readJsonc('../wrangler.jsonc');
  assert.equal(config.env, undefined, 'an env block would override top-level vars');
  const value = config.vars && config.vars.ADMIN_NPUBS;
  assert.equal(typeof value, 'string');
  const npubs = value.split(',').map((part) => part.trim()).filter(Boolean);
  assert.ok(npubs.length >= 1);
  for (const npub of npubs) assert.equal(isNpub(npub), true, npub);
  assert.equal(npubs[0], 'npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf');
  const nodeVersion = readFileSync(new URL('../.node-version', import.meta.url), 'utf8').trim();
  assert.match(nodeVersion, /^\d+(\.\d+)*$/);
  assert.ok(Number(nodeVersion.split('.')[0]) >= 20, `expected Node >= 20 in .node-version, got ${nodeVersion}`);
});
