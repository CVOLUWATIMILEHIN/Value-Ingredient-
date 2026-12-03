import React, { createContext, useContext, useEffect, useState } from 'react';
import type { PageRoute } from '../types/cms';

interface RouterContextValue {
  route: PageRoute;
  navigate: (to: PageRoute, hash?: string) => void;
}

function normalizePath(pathname: string): PageRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (cleaned === '/our-produce') return '/our-products';
  if (cleaned.startsWith('/')) {
    return cleaned as PageRoute;
  }
  return '/';
}

const RouterContext = createContext<RouterContextValue>({
  route: '/',
  navigate: () => {},
});

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<PageRoute>(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (to: PageRoute, hash?: string) => {
    const [rawPath, embeddedHash] = to.split('#');
    const normalized = normalizePath(rawPath || '/');
    const finalHash = hash || embeddedHash;
    const targetUrl = finalHash ? `${normalized}#${finalHash}` : normalized;

    if (window.location.pathname !== normalized || (finalHash && window.location.hash !== `#${finalHash}`)) {
      window.history.pushState({}, '', targetUrl);
    }
    setRoute(normalized);

    if (finalHash) {
      window.setTimeout(() => {
        const el = document.getElementById(finalHash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return <RouterContext.Provider value={{ route, navigate }}>{children}</RouterContext.Provider>;
}

export function useRouter() {
  return useContext(RouterContext);
}
