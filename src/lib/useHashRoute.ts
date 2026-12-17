import { useEffect, useState } from 'react';

export type Route = 'home' | 'configure' | 'workbench' | 'report' | 'guide' | 'case-study';

function parseHash(): Route {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (
    hash === 'configure' ||
    hash === 'workbench' ||
    hash === 'report' ||
    hash === 'guide' ||
    hash === 'case-study'
  ) {
    return hash;
  }
  return 'home';
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(parseHash);

  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
