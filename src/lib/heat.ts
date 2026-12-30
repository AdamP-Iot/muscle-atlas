// More sets, stronger colour. The two ends live in styles.css, so light and dark mode each get their own.
const mix = (share: number) => `color-mix(in oklab, var(--load-high) ${Math.round(share * 100)}%, var(--load-low))`;

export function volumeHeat(sets: number, max: number): string | undefined {
  return sets > 0 ? mix(Math.min(sets / max, 1)) : undefined;
}

export const heatScale = () => 'linear-gradient(in oklab 90deg, var(--load-low), var(--load-high))';
