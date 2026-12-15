import { useEffect, useState } from 'react';
import { normalizePath } from './site';

export function usePathname(initialPath: string): string {
  const [path, setPath] = useState(initialPath);
  useEffect(() => {
    const sync = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [path]);
  return path;
}
