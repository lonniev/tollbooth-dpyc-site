/** Public routes, head metadata, and in-app navigation. Admin is intentionally absent. */

export const ORIGIN = 'https://tollbooth-dpyc.com';

export const APP_STORE_URL = 'https://apps.apple.com/us/app/pricing-studio/id6760925205';

export const CAL_URL = 'https://cal.com/lonnie-vanzandt-dpyc/get-to-know';

export const MAIL = {
  sales: 'sales@tollbooth-dpyc.com',
  partners: 'partners@tollbooth-dpyc.com',
  legal: 'legal@tollbooth-dpyc.com',
  privacy: 'privacy@tollbooth-dpyc.com',
  security: 'security@tollbooth-dpyc.com',
  support: 'support@tollbooth-dpyc.com',
  press: 'press@tollbooth-dpyc.com',
  info: 'info@tollbooth-dpyc.com',
} as const;

export type PageId =
  | 'home'
  | 'pricing-studio'
  | 'products'
  | 'about'
  | 'sales'
  | 'legal'
  | 'not-found'
  | 'admin';

export type LegalId = 'index' | 'terms' | 'privacy' | 'acceptable-use' | 'trademarks' | 'apache' | 'patent';

export type Route = {
  path: string;
  title: string;
  description: string;
  page: PageId;
  legal?: LegalId;
};

export const HOME_TITLE = 'Tollbooth DPYC™ — MCP Monetization for Bitcoin Entrepreneurs';
export const HOME_DESCRIPTION =
  "Don't Pester Your Customer™ — sound-money commerce without KYC or KYT. Pre-funded Bitcoin Lightning balances at the MCP tool layer. Open source, Apache-2.0, Patent Pending.";

export const ROUTES: readonly Route[] = [
  { path: '/', title: HOME_TITLE, description: HOME_DESCRIPTION, page: 'home' },
  {
    path: '/pricing-studio',
    title: 'Pricing Studio — Tollbooth DPYC™',
    description:
      'Pricing Studio is the iPad app for Tollbooth prices: load an operator model, edit it, and diff it before you deploy.',
    page: 'pricing-studio',
  },
  {
    path: '/products',
    title: 'Products — Tollbooth DPYC™',
    description:
      'The tollbooth-dpyc SDK, @tollbooth-dpyc/web, Authorities, the Oracle, Secure Courier, Shortlinks, and the operators on the café.',
    page: 'products',
  },
  {
    path: '/about',
    title: 'Company — Tollbooth DPYC™',
    description:
      'The Phantom Tollbooth on the Lightning turnpike, the DPYC creed, founder Lonnie VanZandt, and how the social contract is governed.',
    page: 'about',
  },
  {
    path: '/sales',
    title: 'Sales — Tollbooth DPYC™',
    description:
      'Advisory sessions on the café, thirty minutes at $100 or an hour at $200, plus operator onboarding and a calendar for a first conversation.',
    page: 'sales',
  },
  {
    path: '/legal',
    title: 'Legal — Tollbooth DPYC™',
    description:
      'Draft terms, privacy, and acceptable use pending owner review, plus trademarks, the Apache-2.0 notice, and a U.S. provisional patent.',
    page: 'legal',
    legal: 'index',
  },
  {
    path: '/legal/terms',
    title: 'Terms of use (draft) — Tollbooth DPYC™',
    description: 'Draft terms of use for tollbooth-dpyc.com, pending owner review. The SDK is Apache-2.0.',
    page: 'legal',
    legal: 'terms',
  },
  {
    path: '/legal/privacy',
    title: 'Privacy (draft) — Tollbooth DPYC™',
    description: 'Draft privacy text for the company site, starting from the Pricing Studio policy. Pending owner review.',
    page: 'legal',
    legal: 'privacy',
  },
  {
    path: '/legal/acceptable-use',
    title: 'Acceptable use (draft) — Tollbooth DPYC™',
    description: 'Draft acceptable-use text for the company site and the social contract, pending owner review.',
    page: 'legal',
    legal: 'acceptable-use',
  },
  {
    path: '/legal/trademarks',
    title: 'Trademarks — Tollbooth DPYC™',
    description: 'DPYC, Tollbooth DPYC, and Don’t Pester Your Customer are trademarks of Lonnie VanZandt.',
    page: 'legal',
    legal: 'trademarks',
  },
  {
    path: '/legal/apache',
    title: 'Apache-2.0 notice — Tollbooth DPYC™',
    description: 'tollbooth-dpyc is licensed under the Apache License, Version 2.0. Copyright 2026 Lonnie VanZandt.',
    page: 'legal',
    legal: 'apache',
  },
  {
    path: '/legal/patent',
    title: 'Patent pending — Tollbooth DPYC™',
    description: 'Patent pending. U.S. Provisional Application No. 64/045,999.',
    page: 'legal',
    legal: 'patent',
  },
];

export const NOT_FOUND: Route = {
  path: '',
  title: 'Page not found — Tollbooth DPYC™',
  description: 'This page is not on tollbooth-dpyc.com.',
  page: 'not-found',
};

export const NAV = [
  { label: 'Products', href: '/products' },
  { label: 'Pricing Studio', href: '/pricing-studio' },
  { label: 'Developers', href: '/#quickstart' },
  { label: 'Company', href: '/about' },
  { label: 'Sales', href: '/sales' },
  { label: 'Legal', href: '/legal' },
] as const;

const STATIC_PREFIXES = ['/pricing-studio/privacy', '/pricing-studio/support', '/llms.txt', '/.well-known/'];

export function normalizePath(pathname: string): string {
  const path = pathname.split('?')[0].split('#')[0] || '/';
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1);
  return path;
}

export function matchRoute(pathname: string): Route {
  const path = normalizePath(pathname);
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { path, title: 'Admin — Tollbooth DPYC™', description: 'Private.', page: 'admin' };
  }
  return ROUTES.find((route) => route.path === path) ?? NOT_FOUND;
}

export function canonicalUrl(route: Route): string {
  return route.path === '/' ? ORIGIN : `${ORIGIN}${route.path}`;
}

export function isAppRoute(href: string, origin = ORIGIN): boolean {
  let url: URL;
  try {
    url = new URL(href, origin);
  } catch {
    return false;
  }
  if (url.origin !== new URL(origin).origin) return false;
  const path = url.pathname;
  if (STATIC_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix))) return false;
  if (/\.[a-z0-9]+$/i.test(path)) return false;
  return true;
}

export function navActive(href: string, path: string, hash: string): boolean {
  const url = new URL(href, ORIGIN);
  const target = normalizePath(url.pathname);
  if (url.hash) return path === target && hash === url.hash;
  if (target === '/legal') return path === '/legal' || path.startsWith('/legal/');
  if (target === '/admin') return path === '/admin' || path.startsWith('/admin/');
  return path === target;
}
