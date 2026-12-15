import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import { normalizePath } from './site';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');

const tree = (
  <StrictMode>
    <App initialPath={normalizePath(window.location.pathname)} />
  </StrictMode>
);

if (root.childElementCount > 0) hydrateRoot(root, tree);
else createRoot(root).render(tree);
