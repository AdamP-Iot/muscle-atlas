const STOPS: [number, number, number, number][] = [
  [0, 0x13, 0x25, 0x4a],
  [0.26, 0x1f, 0x5f, 0xa6],
  [0.55, 0x8f, 0xd0, 0xf5],
  [0.78, 0xf1, 0x9d, 0x91],
  [1, 0xe5, 0x38, 0x3b],
];

export function heat(t: number): string {
  const x = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < STOPS.length - 1 && x > STOPS[i][0]) i++;
  const [p0, r0, g0, b0] = STOPS[i - 1];
  const [p1, r1, g1, b1] = STOPS[i];
  const k = (x - p0) / (p1 - p0);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * k);
  return `rgb(${mix(r0, r1)} ${mix(g0, g1)} ${mix(b0, b1)})`;
}

export const VOLUME_FLOOR = 0.18;

export function volumeHeat(sets: number, max: number): string | undefined {
  if (sets <= 0) return undefined;
  return heat(VOLUME_FLOOR + (1 - VOLUME_FLOOR) * Math.min(sets / max, 1));
}

export function heatScale(from = 0, to = 1): string {
  const steps = 8;
  const stops = Array.from({ length: steps + 1 }, (_, i) => `${heat(from + ((to - from) * i) / steps)} ${(i / steps) * 100}%`);
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}
