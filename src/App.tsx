/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AdminView } from './components/AdminView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StorefrontView } from './components/StorefrontView';
import { StudioProvider } from './context/StudioContext';

type AppRoute = 'storefront' | 'admin';

function getRouteFromHash(): AppRoute {
  return window.location.hash === '#/admin' ? 'admin' : 'storefront';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromHash());

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToStorefront = () => {
    if (window.location.hash !== '#/') {
      window.location.hash = '#/';
    }
    setRoute('storefront');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <ErrorBoundary>
      <StudioProvider>
        {route === 'admin' ? (
          <AdminView onOpenStorefront={navigateToStorefront} />
        ) : (
          <StorefrontView />
        )}
      </StudioProvider>
    </ErrorBoundary>
  );
}
