import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { HOME_DESCRIPTION, HOME_TITLE, ROUTES, matchRoute } from '../src/site.ts';

const sha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

test('app store privacy and support files are unchanged', () => {
  assert.equal(sha('public/pricing-studio/privacy.html'), '792868b293d134b641744cb73d16421dca69422d826351543b0f2b12c6e08e69');
  assert.equal(sha('public/pricing-studio/support.html'), '781084eecadc9e9b9c0c03881a3fb1c07783233cbbcfd3957bda00dc8b38fedf');
});

test('prerendered routes, preserved home meta, and no admin in the sitemap', () => {
  const home = readFileSync('dist/index.html', 'utf8');
  assert.match(home, new RegExp(`<title>${HOME_TITLE}</title>`));
  assert.match(home, new RegExp(HOME_DESCRIPTION.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(home, /property="og:image" content="https:\/\/tollbooth-dpyc\.com\/og-image\.png"/);
  for (const id of ['how', 'quickstart', 'getting-started', 'pricing-studio', 'operators']) {
    assert.match(home, new RegExp(`id="${id}"`));
  }
  assert.match(home, /MCP Monetization for Bitcoin Entrepreneurs/);
  assert.match(home, /apps\.apple\.com\/us\/app\/pricing-studio\/id6760925205/);

  for (const route of ROUTES) {
    if (route.path === '/') continue;
    const file = `dist${route.path}/index.html`;
    const html = readFileSync(file, 'utf8');
    assert.match(html, new RegExp(`<title>${route.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(html, new RegExp(`rel="canonical" href="https://tollbooth-dpyc.com${route.path}"`));
    assert.match(html, /property="og:image"/);
    assert.match(html, /<h1[\s>]/);
  }

  const footer = home.slice(home.indexOf('<footer'), home.lastIndexOf('</footer>'));
  for (const href of ['/products', '/pricing-studio', '/about', '/sales', '/legal']) {
    assert.match(footer, new RegExp(`href="${href}"`));
    assert.equal(matchRoute(href).page === 'not-found', false);
  }
  assert.match(footer, /href="\/admin"[^>]*rel="nofollow"/);
  assert.match(footer, />Admin</);
  assert.equal(matchRoute('/admin').page, 'admin');
  const primary = home.slice(home.indexOf('<nav'), home.indexOf('</nav>'));
  assert.doesNotMatch(primary, /href="\/admin"/);
  assert.match(readFileSync('public/robots.txt', 'utf8'), /Disallow:\s*\/admin/);

  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  assert.match(sitemap, /https:\/\/tollbooth-dpyc\.com\/products/);
  assert.doesNotMatch(sitemap, /\/admin/);
  const admin = readFileSync('dist/admin/index.html', 'utf8');
  assert.match(admin, /noindex/);
  assert.doesNotMatch(admin, /<h1/);
  const redirects = readFileSync('public/_redirects', 'utf8');
  assert.doesNotMatch(redirects, /^\s*\/\*\s/m);
  assert.match(readFileSync('public/.well-known/security.txt', 'utf8'), /Contact: mailto:security@tollbooth-dpyc\.com/);
  assert.match(readFileSync('public/.well-known/security.txt', 'utf8'), /Expires: 2027-12-15T23:59:59\.000Z/);
  const trademarks = readFileSync('dist/legal/trademarks/index.html', 'utf8');
  assert.doesNotMatch(trademarks, /Ridgeline|05491/);
  assert.match(readFileSync('dist/legal/terms/index.html', 'utf8'), /DRAFT/);
  assert.match(readFileSync('public/llms.txt', 'utf8'), /#quickstart/);
  assert.match(readFileSync('public/llms.txt', 'utf8'), /#operators/);
});
