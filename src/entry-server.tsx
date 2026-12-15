import { renderToString } from 'react-dom/server';
import App from './App';
import { normalizePath } from './site';

export function render(url: string): string {
  return renderToString(<App initialPath={normalizePath(url)} />);
}
