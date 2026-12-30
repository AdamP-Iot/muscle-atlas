// Like metal in a forge: more sets, hotter colour. The list and the 3D body share these colours.
const STOPS = ['#4a2473', '#a8246b', '#e5413f', '#ff8a1e', '#ffc83a'].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));

export function volumeHeat(sets: number, max: number): string | undefined {
  if (sets <= 0) return undefined;
  const at = Math.min(sets / max, 1) * (STOPS.length - 1);
  const i = Math.min(Math.floor(at), STOPS.length - 2);
  return '#' + STOPS[i].map((v, n) => Math.round(v + (STOPS[i + 1][n] - v) * (at - i)).toString(16).padStart(2, '0')).join('');
}

export const heatScale = () => `linear-gradient(90deg, ${STOPS.map((c) => `rgb(${c.join()})`).join()})`;
