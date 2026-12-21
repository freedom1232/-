import { useEffect, useRef, useState } from 'react';

export type Route =
  | 'home'
  | 'configure'
  | 'workbench'
  | 'report'
  | 'guide'
  | 'case-study'
  | 'eval'
  | 'prd';

function parseHash(): Route {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (
    hash === 'configure' ||
    hash === 'workbench' ||
    hash === 'report' ||
    hash === 'guide' ||
    hash === 'case-study' ||
    hash === 'eval' ||
    hash === 'prd'
  ) {
    return hash;
  }
  return 'home';
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(parseHash);
  const current = useRef<Route>(route);

  useEffect(() => {
    const onChange = () => {
      const next = parseHash();
      if (next === current.current) return;
      current.current = next;
      setRoute(next);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
