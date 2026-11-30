const API = '/api';
let disabled = false;

export type TrackEvent =
  | { type: 'pageview'; path: string; ref?: string }
  | { type: 'muscle'; id: string }
  | { type: 'group'; id: string }
  | { type: 'exercise'; id: string };

const seen = new Set<string>();

export function track(e: TrackEvent) {
  if (disabled) return;
  try {
    if (navigator.doNotTrack === '1') return;
    if (location.protocol === 'file:') return;
  } catch {
    return;
  }
  const key = JSON.stringify(e);
  if (e.type !== 'pageview' && seen.has(key)) return;
  seen.add(key);
  const body = JSON.stringify({ ...e, w: Math.round(innerWidth) });
  try {
    const ok = navigator.sendBeacon?.(`${API}/track`, new Blob([body], { type: 'application/json' }));
    if (!ok) void fetch(`${API}/track`, { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => (disabled = true));
  } catch {
    disabled = true;
  }
}

export interface PublicStats {
  total: number;
  today: number;
  topMuscles: { id: string; n: number }[];
  topExercises: { id: string; n: number }[];
}

export async function fetchPublicStats(): Promise<PublicStats | null> {
  try {
    const r = await fetch(`${API}/stats`, { headers: { accept: 'application/json' } });
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null;
    return (await r.json()) as PublicStats;
  } catch {
    return null;
  }
}
