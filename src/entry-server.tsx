import { renderToString } from 'react-dom/server';
import App from './App';
import { canonicalUrl, normalizePath, NOT_FOUND, ROUTES } from './site';

export { canonicalUrl, NOT_FOUND, ROUTES };

export function render(url: string): string {
  return renderToString(<App initialPath={normalizePath(url)} />);
}
