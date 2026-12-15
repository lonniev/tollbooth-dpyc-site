declare const __APP_VERSION__: string;

import { MAIL, normalizePath } from '../site';
import SiteLink from './SiteLink';

const repos = [
  { label: 'tollbooth-dpyc', url: 'https://github.com/lonniev/tollbooth-dpyc' },
  { label: 'dpyc-community', url: 'https://github.com/lonniev/dpyc-community' },
  { label: 'tollbooth-sample', url: 'https://github.com/lonniev/tollbooth-sample' },
  { label: 'tollbooth-pricing-studio', url: 'https://github.com/lonniev/tollbooth-pricing-studio' },
  { label: 'tollbooth-authority', url: 'https://github.com/lonniev/tollbooth-authority' },
  { label: 'dpyc-oracle', url: 'https://github.com/lonniev/dpyc-oracle' },
  { label: 'tollbooth-web', url: 'https://github.com/lonniev/tollbooth-web' },
];

const visit = [
  { label: 'Products', href: '/products' },
  { label: 'Pricing Studio', href: '/pricing-studio' },
  { label: 'Company', href: '/about' },
  { label: 'Sales', href: '/sales' },
  { label: 'Legal', href: '/legal' },
  { label: 'App privacy', href: '/pricing-studio/privacy' },
  { label: 'App support', href: '/pricing-studio/support' },
];

export default function Footer({ path }: { path: string }) {
  const onAdmin = normalizePath(path) === '/admin' || normalizePath(path).startsWith('/admin/');
  return (
    <footer className="mt-auto border-t border-ink-400/30 bg-ink-800">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-300">Visit</p>
          <ul className="mt-4 space-y-2 text-sm">
            {visit.map((item) => (
              <li key={item.href}>
                <SiteLink href={item.href} className="text-ink-100 hover:text-brand-300">
                  {item.label}
                </SiteLink>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-300">tollbooth-dpyc.com</p>
          <ul className="mt-4 space-y-2 text-sm">
            {Object.entries(MAIL).map(([name, address]) => (
              <li key={name}>
                <a className="text-ink-100 hover:text-brand-300" href={`mailto:${address}`}>
                  {name}@
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-300">Code</p>
          <ul className="mt-4 space-y-2 text-sm">
            {repos.map((repo) => (
              <li key={repo.url}>
                <a className="text-ink-100 hover:text-brand-300" href={repo.url} target="_blank" rel="noreferrer">
                  {repo.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto max-w-6xl space-y-2 px-6 pb-12 text-xs leading-relaxed text-ink-300">
        <p>
          <strong className="text-ink-100">Tollbooth DPYC™</strong>, <strong className="text-ink-100">DPYC™</strong>, and{' '}
          <strong className="text-ink-100">Don't Pester Your Customer™</strong> are common-law trademarks of Lonnie VanZandt,
          Panton, Vermont.
        </p>
        <p>
          Open source —{' '}
          <a className="underline underline-offset-2 hover:text-brand-300" href="https://github.com/lonniev/tollbooth-dpyc/blob/main/LICENSE">
            Apache-2.0 licensed
          </a>
          .{' '}
          <a
            className="underline underline-offset-2 hover:text-brand-300"
            href="https://patentcenter.uspto.gov/applications/64045999"
          >
            Patent Pending — U.S. Provisional App. No. 64/045,999
          </a>
          . Site v{__APP_VERSION__}.
        </p>
        <p>
          <SiteLink
            href="/admin"
            rel="nofollow"
            ariaCurrent={onAdmin ? 'page' : undefined}
            className={onAdmin ? 'text-brand-300' : 'text-ink-300 hover:text-ink-100'}
          >
            Admin
          </SiteLink>
        </p>
      </div>
    </footer>
  );
}
