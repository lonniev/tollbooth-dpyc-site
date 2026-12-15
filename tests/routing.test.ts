import assert from 'node:assert/strict';
import test from 'node:test';
import { NAV, ROUTES, isAppRoute, matchRoute, normalizePath } from '../src/site.ts';

test('routes are unique and admin is not among them', () => {
  const paths = ROUTES.map((route) => route.path);
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.includes('/'));
  assert.ok(paths.includes('/pricing-studio'));
  assert.ok(paths.includes('/legal/trademarks'));
  assert.equal(paths.some((path) => path.startsWith('/admin')), false);
});

test('navigation targets resolve', () => {
  for (const item of NAV) {
    const url = new URL(item.href, 'https://tollbooth-dpyc.com');
    if (url.hash) assert.equal(normalizePath(url.pathname), '/');
    else assert.equal(matchRoute(url.pathname).page === 'not-found', false);
  }
});

test('matchRoute keeps the front door and ignores a trailing slash', () => {
  assert.equal(matchRoute('/').page, 'home');
  assert.equal(matchRoute('/products/').path, '/products');
  assert.equal(matchRoute('/admin/mail').page, 'admin');
  assert.equal(matchRoute('/missing').page, 'not-found');
});

test('static app-store pages are not client-routed', () => {
  assert.equal(isAppRoute('/pricing-studio/privacy'), false);
  assert.equal(isAppRoute('/pricing-studio/support.html'), false);
  assert.equal(isAppRoute('/llms.txt'), false);
  assert.equal(isAppRoute('/products'), true);
});
