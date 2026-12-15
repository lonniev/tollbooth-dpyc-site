import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV, navActive } from '../site';
import SiteLink from './SiteLink';

export default function Nav({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState('');

  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, [path]);

  const itemClass = (href: string, mobile: boolean) => {
    const active = navActive(href, path, hash);
    const base = mobile
      ? 'block rounded-md px-3 py-3 text-2xl font-light'
      : 'text-[13.5px] font-semibold whitespace-nowrap';
    return `${base} ${active ? 'text-brand-300' : 'text-ink-50 hover:text-brand-300'}`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink-400/50 bg-ink-800/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <SiteLink href="/" className="flex min-w-0 items-center gap-3">
          <img src="/dpyc-logo.png" alt="" className="h-9 w-9" />
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight">Tollbooth DPYC</span>
        </SiteLink>
        <nav className="hidden items-center gap-5 min-[800px]:flex" aria-label="Primary">
          {NAV.map((item) => (
            <SiteLink key={item.href} href={item.href} className={itemClass(item.href, false)}>
              {item.label}
            </SiteLink>
          ))}
        </nav>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-md border border-ink-400/60 px-3 py-2 text-sm font-semibold min-[800px]:hidden"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      {open && (
        <nav
          id="site-menu"
          className="border-t border-ink-400/40 px-5 py-4 min-[800px]:hidden"
          aria-label="Primary"
          onClick={() => setOpen(false)}
        >
          {NAV.map((item) => (
            <SiteLink key={item.href} href={item.href} className={itemClass(item.href, true)}>
              {item.label}
            </SiteLink>
          ))}
        </nav>
      )}
    </header>
  );
}
