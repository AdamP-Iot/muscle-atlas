import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'muscle'; id: string }
  | { name: 'group'; id: string }
  | { name: 'exercise'; id: string; from?: string }
  | { name: 'stats' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [a, b, c, d] = parts;
  if (a === 'muscle' && b) {
    if (c === 'exercise' && d) return { name: 'exercise', id: d, from: `muscle/${b}` };
    return { name: 'muscle', id: b };
  }
  if (a === 'group' && b) {
    if (c === 'exercise' && d) return { name: 'exercise', id: d, from: `group/${b}` };
    return { name: 'group', id: b };
  }
  if (a === 'exercise' && b) return { name: 'exercise', id: b };
  if (a === 'stats') return { name: 'stats' };
  return { name: 'home' };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash));
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function go(path: string) {
  const next = path ? `#/${path}` : '#/';
  if (location.hash !== next) location.hash = next;
}

export function openExercise(id: string, route: Route) {
  if (route.name === 'muscle' || route.name === 'group') go(`${route.name}/${route.id}/exercise/${id}`);
  else if (route.name === 'exercise' && route.from) go(`${route.from}/exercise/${id}`);
  else go(`exercise/${id}`);
}

export function closeExercise(route: Route) {
  if (route.name === 'exercise') go(route.from ?? '');
}
