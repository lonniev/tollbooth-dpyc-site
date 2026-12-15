import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from '../src/App';

const NPUB = 'npub1l94pd4qu4eszrl6ek032ftcnsu3tt9a7xvq2zp7eaxeklp6mrpzssmq8pf';

const book = {
  version: 1,
  aliases: [
    { local: 'sales', destination: 'lonniev@gmail.com', enabled: true },
    { local: 'press', destination: 'lonniev@gmail.com', enabled: false },
  ],
};

const directory = {
  verified: [{ email: 'lonniev@gmail.com' }],
  pending: [{ email: 'lonniev+press@gmail.com' }],
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function installFetch(aliasesStatus = 200, destinationsStatus = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/admin/session')) return json(200, { npub: NPUB });
      if (url.includes('/api/admin/aliases')) {
        if (aliasesStatus !== 200) return json(aliasesStatus, { error: 'Alias book unreadable' });
        return json(200, book);
      }
      if (url.includes('/api/admin/destinations')) {
        if (destinationsStatus !== 200) return json(destinationsStatus, { error: 'CF_EMAIL_ROUTING_TOKEN is not set' });
        return json(200, directory);
      }
      return json(404, { error: 'missing' });
    }),
  );
}

beforeEach(() => {
  window.history.pushState(null, '', '/admin');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function expectSiteChrome() {
  const header = document.querySelector('header');
  expect(header).toBeTruthy();
  expect(header?.querySelector('a[href="/"]')).toBeTruthy();
  expect(header?.querySelector('a[href="/products"]')).toBeTruthy();
  expect(header?.querySelector('a[href="/pricing-studio"]')).toBeTruthy();
  expect(header?.querySelector('a[href="/about"]')).toBeTruthy();
  expect(header?.querySelector('a[href="/admin"]')).toBeNull();
  const admin = document.querySelector('footer a[href="/admin"]');
  expect(admin?.getAttribute('rel')).toBe('nofollow');
  expect(admin?.getAttribute('aria-current')).toBe('page');
  expect(document.querySelector('footer')).toBeTruthy();
}

async function seeTheEditor() {
  expect(await screen.findByRole('heading', { name: 'Add an alias' })).toBeTruthy();
  expect(screen.getByText('sales@tollbooth-dpyc.com')).toBeTruthy();
  expect(screen.getByText('press@tollbooth-dpyc.com')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
}

test('a signed-in admin at /admin sees the alias list and the add form', async () => {
  installFetch();
  render(<App initialPath="/admin" />);
  expectSiteChrome();
  expect(await screen.findByText('Loading…')).toBeTruthy();
  await seeTheEditor();
  expectSiteChrome();
});

test('signed out, the admin route still has the shared header and footer', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => json(401, { error: 'Sign in required' })),
  );
  render(<App initialPath="/admin" />);
  expectSiteChrome();
  expect(screen.queryByRole('heading', { name: 'Add an alias' })).toBeNull();
  expect(await screen.findByRole('heading', { name: /Sign in to Tollbooth Authority/ })).toBeTruthy();
  expectSiteChrome();
});

test('a signed-in admin at /admin/mail/ sees the same editor', async () => {
  window.history.pushState(null, '', '/admin/mail/');
  installFetch();
  render(<App initialPath="/admin/mail/" />);
  await seeTheEditor();
});

test('client-side navigation between /admin and /admin/mail keeps the editor', async () => {
  installFetch();
  render(<App initialPath="/admin" />);
  await seeTheEditor();
  fireEvent.click(screen.getByRole('link', { name: 'Email aliases' }));
  expect(window.location.pathname).toBe('/admin/mail');
  await seeTheEditor();
  window.history.pushState(null, '', '/admin');
  window.dispatchEvent(new PopStateEvent('popstate'));
  await seeTheEditor();
});

test('a destinations failure shows the banner and disables Add', async () => {
  installFetch(200, 503);
  render(<App initialPath="/admin" />);
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'CF_EMAIL_ROUTING_TOKEN is not set');
  expect((screen.getByRole('button', { name: 'Add' }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByText('sales@tollbooth-dpyc.com')).toBeTruthy();
});

test('an aliases failure shows the error', async () => {
  installFetch(500, 200);
  render(<App initialPath="/admin" />);
  expect(await screen.findByText('Alias book unreadable')).toBeTruthy();
  expect(screen.queryByText('sales@tollbooth-dpyc.com')).toBeNull();
});
