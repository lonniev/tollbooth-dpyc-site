import { renderToString } from 'react-dom/server';
import App from './App';
import { ADMIN_SETTINGS } from './admin/registry';
import { canonicalUrl, normalizePath, NOT_FOUND, ROUTES } from './site';

export { ADMIN_SETTINGS, canonicalUrl, NOT_FOUND, ROUTES };

export function render(url: string): string {
  return renderToString(<App initialPath={normalizePath(url)} />);
}
