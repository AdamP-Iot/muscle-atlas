import type { Drawable, Frame } from './rig';

const f = (n: number) => (Math.round(n * 10) / 10).toString();
const pt = (p: [number, number]) => `${f(p[0])},${f(p[1])}`;

export function frameToSvg(frame: Frame, box: [number, number, number, number]): string {
  const order: Record<string, number> = { ground: 0, back: 1, far: 2, body: 3, near: 4, glow: 5, front: 6 };
  const layerOf = (d: Drawable): string => {
    if (d.k === 'ground') return 'ground';
    if (d.k === 'glow' || d.k === 'glowBlob' || d.k === 'glowPath') return 'glow';
    return d.layer;
  };
  const items = [...frame.items].sort((a, b) => order[layerOf(a)] - order[layerOf(b)]);
  let glow = '';
  let back = '';
  let front = '';
  for (const d of items) {
    let out = '';
    switch (d.k) {
      case 'ground':
        out += `<line class="a-ground" x1="${f(box[0])}" x2="${f(box[0] + box[2])}" y1="${f(d.y)}" y2="${f(d.y)}"/>`;
        break;
      case 'limb':
        out += `<line class="a-limb a-${d.layer}" x1="${f(d.a[0])}" y1="${f(d.a[1])}" x2="${f(d.b[0])}" y2="${f(d.b[1])}" stroke-width="${f(d.w)}"/>`;
        break;
      case 'poly':
        out += `<polygon class="a-torso" points="${d.pts.map(pt).join(' ')}"/>`;
        break;
      case 'head':
        out += `<circle class="a-head" cx="${f(d.c[0])}" cy="${f(d.c[1])}" r="${f(d.r)}"/>`;
        break;
      case 'glow':
        glow += `<line class="a-glow a-${d.tone}" x1="${f(d.a[0])}" y1="${f(d.a[1])}" x2="${f(d.b[0])}" y2="${f(d.b[1])}" stroke-width="${f(d.w)}"/>`;
        break;
      case 'glowBlob':
        glow += `<ellipse class="a-glowfill a-${d.tone}" cx="${f(d.c[0])}" cy="${f(d.c[1])}" rx="${f(d.rx)}" ry="${f(d.ry)}" transform="rotate(${f(d.rot)} ${pt(d.c)})"/>`;
        break;
      case 'glowPath':
        glow += `<path class="a-glowfill a-${d.tone}" d="${d.d}"/>`;
        break;
      case 'prop':
        if (d.shape === 'rect') {
          out += `<rect class="a-prop" x="${f(d.c[0] - d.w / 2)}" y="${f(d.c[1] - d.h / 2)}" width="${f(d.w)}" height="${f(d.h)}" rx="3" transform="rotate(${f(d.rot)} ${pt(d.c)})"/>`;
        } else if (d.shape === 'circle') {
          if (d.style === 'plate') {
            out += `<circle class="a-plate" cx="${f(d.c[0])}" cy="${f(d.c[1])}" r="${f(d.r)}"/><circle class="a-plate-hub" cx="${f(d.c[0])}" cy="${f(d.c[1])}" r="${f(d.r * 0.22)}"/>`;
          } else if (d.style === 'db') {
            out += `<rect class="a-plate" x="${f(d.c[0] - d.r)}" y="${f(d.c[1] - d.r * 0.75)}" width="${f(d.r * 2)}" height="${f(d.r * 1.5)}" rx="${f(d.r * 0.4)}"/>`;
          } else {
            out += `<circle class="a-${d.style}" cx="${f(d.c[0])}" cy="${f(d.c[1])}" r="${f(d.r)}"/>`;
          }
        } else {
          out += `<line class="a-${d.style}" x1="${f(d.a[0])}" y1="${f(d.a[1])}" x2="${f(d.b[0])}" y2="${f(d.b[1])}"/>`;
        }
        break;
    }
    if (layerOf(d) === 'front') front += out;
    else back += out;
  }
  return `${back}<g class="a-halo" filter="url(#glowBlur)">${glow}</g><g>${glow}</g>${front}`;
}
