import type { MouseEvent, ReactNode } from 'react';
import { isAppRoute, normalizePath } from '../site';

function followLink(event: MouseEvent<HTMLAnchorElement>, href: string): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!isAppRoute(href, window.location.origin)) return;
  const url = new URL(href, window.location.origin);
  event.preventDefault();
  const next = url.pathname + url.search + url.hash;
  const same = normalizePath(url.pathname) === normalizePath(window.location.pathname);
  history.pushState(null, '', next);
  if (same && url.hash) {
    document.getElementById(url.hash.slice(1))?.scrollIntoView();
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export default function SiteLink({
  href,
  className,
  rel,
  ariaCurrent,
  children,
}: {
  href: string;
  className?: string;
  rel?: string;
  ariaCurrent?: 'page' | undefined;
  children: ReactNode;
}) {
  return (
    <a href={href} className={className} rel={rel} aria-current={ariaCurrent} onClick={(event) => followLink(event, href)}>
      {children}
    </a>
  );
}
