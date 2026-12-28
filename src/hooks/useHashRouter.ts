import { useCallback, useEffect, useState } from 'react';

export interface ParsedRoute {
  raw: string;
  pathname: string;
  params: URLSearchParams;
  segments: string[];
}

function parseHash(): ParsedRoute {
  const rawHash = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = rawHash.split('?');
  const normalized = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const cleanPath = normalized.length > 1 ? normalized.replace(/\/+$/, '') : normalized;
  const segments = cleanPath.split('/').filter(Boolean);
  return {
    raw: rawHash,
    pathname: cleanPath,
    params: new URLSearchParams(queryPart),
    segments,
  };
}

export function useHashRouter() {
  const [route, setRoute] = useState<ParsedRoute>(() => parseHash());

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`;
    if (`#${target}` === window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = target;
  }, []);

  return { route, navigate };
}
