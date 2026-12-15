import { lazy, Suspense, useEffect } from 'react';
import Footer from './components/Footer';
import Nav from './components/Nav';
import { usePathname } from './usePathname';
import { matchRoute } from './site';
import AboutPage from './pages/AboutPage';
import HomePage from './pages/HomePage';
import LegalPage from './pages/LegalPage';
import NotFoundPage from './pages/NotFoundPage';
import PricingStudioPage from './pages/PricingStudioPage';
import ProductsPage from './pages/ProductsPage';
import SalesPage from './pages/SalesPage';

const AdminPage = lazy(() => import('./pages/AdminPage'));

function Page({ path }: { path: string }) {
  const route = matchRoute(path);
  if (route.page === 'home') return <HomePage />;
  if (route.page === 'pricing-studio') return <PricingStudioPage />;
  if (route.page === 'products') return <ProductsPage />;
  if (route.page === 'about') return <AboutPage />;
  if (route.page === 'sales') return <SalesPage />;
  if (route.page === 'legal' && route.legal) return <LegalPage id={route.legal} />;
  if (route.page === 'admin') {
    return (
      <Suspense fallback={<p className="px-6 py-16 text-ink-200">Loading admin…</p>}>
        <AdminPage path={path} />
      </Suspense>
    );
  }
  return <NotFoundPage />;
}

export default function App({ initialPath }: { initialPath: string }) {
  const path = usePathname(initialPath);
  const route = matchRoute(path);

  useEffect(() => {
    if (route.page === 'admin') return;
    document.title = route.title;
  }, [route.page, route.title]);

  if (route.page === 'admin') return <Page path={path} />;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-brand-400 focus:px-3 focus:py-2 focus:text-ink-800">
        Skip to content
      </a>
      <Nav path={path} />
      <main id="content" className="flex-1">
        <Page path={path} />
      </main>
      <Footer />
    </div>
  );
}
