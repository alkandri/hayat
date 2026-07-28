// src/hooks/useCurrentRoute.ts
import { useSyncExternalStore } from 'react';

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  window.addEventListener('popstate', cb);
  return () => {
    window.removeEventListener('hashchange', cb);
    window.removeEventListener('popstate', cb);
  };
};

const getRoute = () =>
  window.location.hash ? window.location.hash.replace(/^#/, '') : window.location.pathname;

/** React 18-safe current-route hook for hash-based SPAs. */
export function useCurrentRoute(): string {
  return useSyncExternalStore(subscribe, getRoute, () => '/');
}
