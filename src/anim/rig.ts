import type {
  AnimSpec, FrontGlow, FrontPose, Limb3, Seg, SideGlow, SideJoint, SidePose, Tempo, Tone,
} from './types';

type V = [number, number];

export const LEN = { torso: 92, neck: 22, headR: 15, upperArm: 54, forearm: 50, hand: 14, thigh: 74, shin: 70, foot: 24 };
export const WIDTH: Record<Seg, number> = { torso: 30, upperArm: 15, forearm: 12, hand: 9, thigh: 24, shin: 17, foot: 9 };

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (a: number): V => [Math.sin(rad(a)), Math.cos(rad(a))];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const len = (a: V) => Math.hypot(a[0], a[1]);
const lerpV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export const DEFAULT_TEMPO: Tempo = [1, 0.4, 2, 0.5];

export type Phase = 'lift' | 'squeeze' | 'lower' | 'stretch';
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function timeline(tempo: Tempo, t: number): { s: number; phase: Phase; intensity: number; p: number } {
  const [c, top, e, bottom] = tempo;
  const T = c + top + e + bottom;
  let x = ((t % T) + T) % T;
  const p = x / T;
  if (x < c) {
    const s = ease(x / c);
    return { s, phase: 'lift', intensity: 0.55 + 0.45 * s, p };
  }
  x -= c;
  if (x < top) return { s: 1, phase: 'squeeze', intensity: 1, p };
  x -= top;
  if (x < e) {
    const s = 1 - ease(x / e);
    return { s, phase: 'lower', intensity: 0.78, p };
  }
  return { s: 0, phase: 'stretch', intensity: 0.5, p };
}

export const tempoTotal = (t: Tempo) => t[0] + t[1] + t[2] + t[3];

function lerpDeep<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) || Number.isNaN(b)) return (Number.isNaN(a) ? b : a) as T;
    return (a + (b - a) * t) as T;
  }
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => lerpDeep(v, b[i], t)) as T;
  if (a && b && typeof a === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(a as object)) {
      const av = (a as Record<string, unknown>)[k];
      const bv = (b as Record<string, unknown>)[k];
      out[k] = av === undefined ? bv : bv === undefined ? av : lerpDeep(av, bv, t);
    }
    return out as T;
  }
  return (t < 0.5 ? a : b) as T;
}

export function poseAt<T>(path: T[], s: number): T {
  if (path.length === 1) return path[0];
  const x = Math.min(0.9999, Math.max(0, s)) * (path.length - 1);
  const i = Math.floor(x);
  return lerpDeep(path[i], path[i + 1], x - i);
}

export type Drawable =
  | { k: 'limb'; a: V; b: V; w: number; layer: 'far' | 'body' | 'near' }
  | { k: 'poly'; pts: V[]; layer: 'body' }
  | { k: 'head'; c: V; r: number; layer: 'far' | 'body' }
  | { k: 'glow'; a: V; b: V; w: number; tone: Tone }
  | { k: 'glowBlob'; c: V; rx: number; ry: number; rot: number; tone: Tone }
  | { k: 'glowPath'; d: string; tone: Tone }
  | { k: 'prop'; shape: 'rect'; c: V; w: number; h: number; rot: number; layer: 'back' | 'front' }
  | { k: 'prop'; shape: 'circle'; c: V; r: number; style: 'plate' | 'pad' | 'pulley' | 'bar' | 'db' | 'handle'; layer: 'back' | 'front' }
  | { k: 'prop'; shape: 'line'; a: V; b: V; style: 'cable' | 'bar' | 'rail'; layer: 'back' | 'front' }
  | { k: 'ground'; y: number };

export interface Frame {
  items: Drawable[];
  points: V[];
}

function sideJoints(p: SidePose): Record<SideJoint, V> {
  const hip: V = [0, 0];
  const knee = add(hip, dir(p.thigh), LEN.thigh);
  const ankle = add(knee, dir(p.shin), LEN.shin);
  const toe = add(ankle, dir(p.foot), LEN.foot);
  const heel = add(ankle, dir(p.foot), -7);
  const shoulder = add(hip, dir(p.torso), LEN.torso);
  const elbow = add(shoulder, dir(p.upperArm), LEN.upperArm * p.uaScale);
  const wrist = add(elbow, dir(p.forearm), LEN.forearm * p.faScale);
  const knuckle = add(wrist, dir(p.hand), LEN.hand);
  const ha = Number.isNaN(p.head) ? p.torso : p.head;
  const head = add(shoulder, dir(ha), LEN.neck + LEN.headR);
  return { hip, knee, ankle, toe, heel, shoulder, elbow, wrist, knuckle, head };
}

const SEG_JOINTS: Record<Seg, [SideJoint, SideJoint]> = {
  torso: ['hip', 'shoulder'],
  upperArm: ['shoulder', 'elbow'],
  forearm: ['elbow', 'wrist'],
  hand: ['wrist', 'knuckle'],
  thigh: ['hip', 'knee'],
  shin: ['knee', 'ankle'],
  foot: ['heel', 'toe'],
};

function frontNormal(seg: Seg, a: V, b: V): V {
  const v = sub(b, a);
  const l = len(v) || 1;
  const n: V = [v[1] / l, -v[0] / l];
  return seg === 'torso' ? [-n[0], -n[1]] : n;
}

export function sideFrame(spec: Extract<AnimSpec, { rig: 'side' }>, s: number, intensity: number): Frame {
  const pose = poseAt(spec.path, s);
  const raw = sideJoints(pose);
  const o = raw[spec.anchor];
  const J = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, sub(v, o)])) as Record<SideJoint, V>;
  const items: Drawable[] = [];
  const points: V[] = Object.values(J);
  const FAR: V = [-5, -3];

  for (const pr of spec.props ?? []) {
    if (pr.kind === 'rect') {
      items.push({ k: 'prop', shape: 'rect', c: [pr.x, pr.y], w: pr.w, h: pr.h, rot: pr.rot ?? 0, layer: 'back' });
      const r = Math.hypot(pr.w, pr.h) / 2;
      points.push([pr.x - r * 0.7, pr.y - pr.h / 2], [pr.x + r * 0.7, pr.y + pr.h / 2]);
    } else if (pr.kind === 'cable') {
      items.push({ k: 'prop', shape: 'line', a: pr.from, b: J[pr.to], style: 'cable', layer: 'back' });
      items.push({ k: 'prop', shape: 'circle', c: pr.from, r: 6, style: 'pulley', layer: 'back' });
      points.push(pr.from);
    } else if (pr.kind === 'bar') {
      items.push({ k: 'prop', shape: 'line', a: [pr.at[0] - 26, pr.at[1]], b: [pr.at[0] + 26, pr.at[1]], style: 'rail', layer: 'back' });
      points.push([pr.at[0] - 30, pr.at[1] - 10], [pr.at[0] + 30, pr.at[1] + 10]);
    }
  }

  const limb = (a: V, b: V, w: number, layer: 'far' | 'body' | 'near') => items.push({ k: 'limb', a, b, w, layer });
  const far = (v: V) => add(v, FAR);

  limb(far(J.hip), far(J.knee), WIDTH.thigh, 'far');
  limb(far(J.knee), far(J.ankle), WIDTH.shin, 'far');
  limb(far(J.heel), far(J.toe), WIDTH.foot, 'far');
  limb(far(J.shoulder), far(J.elbow), WIDTH.upperArm, 'far');
  limb(far(J.elbow), far(J.wrist), WIDTH.forearm, 'far');
  limb(far(J.wrist), far(J.knuckle), WIDTH.hand, 'far');

  const tn = frontNormal('torso', J.hip, J.shoulder);
  const tv = sub(J.shoulder, J.hip);
  const tl = len(tv) || 1;
  const tu: V = [tv[0] / tl, tv[1] / tl];
  const P = (along: number, out: number): V => add(add(J.hip, tu, along * tl), tn, out);
  items.push({
    k: 'poly',
    layer: 'body',
    pts: [P(-0.08, -13), P(0.12, -15), P(0.55, -12), P(0.92, -15), P(1.06, -9), P(1.06, 9), P(0.86, 17), P(0.62, 15), P(0.32, 11), P(0.05, 13), P(-0.1, 6)],
  });
  const neckBase = J.shoulder;
  const headDir = sub(J.head, neckBase);
  limb(neckBase, add(neckBase, headDir, 0.55), 11, 'body');
  items.push({ k: 'head', c: J.head, r: LEN.headR, layer: 'body' });

  limb(J.hip, J.knee, WIDTH.thigh, 'near');
  limb(J.knee, J.ankle, WIDTH.shin, 'near');
  limb(J.heel, J.toe, WIDTH.foot, 'near');
  limb(J.shoulder, J.elbow, WIDTH.upperArm, 'near');
  limb(J.elbow, J.wrist, WIDTH.forearm, 'near');
  limb(J.wrist, J.knuckle, WIDTH.hand, 'near');

  for (const g of spec.glow) items.push(...sideGlow(g, J, intensity));

  for (const pr of spec.props ?? []) {
    if (pr.kind === 'plate') {
      const c = add(J[pr.at], [pr.dx ?? 0, pr.dy ?? 0]);
      items.push({ k: 'prop', shape: 'circle', c, r: pr.r, style: 'plate', layer: 'front' });
      points.push([c[0] - pr.r, c[1] - pr.r], [c[0] + pr.r, c[1] + pr.r]);
    } else if (pr.kind === 'dumbbell') {
      items.push({ k: 'prop', shape: 'circle', c: J[pr.at], r: 9, style: 'db', layer: 'front' });
    } else if (pr.kind === 'handle') {
      items.push({ k: 'prop', shape: 'circle', c: J[pr.at], r: 4.5, style: 'handle', layer: 'front' });
    } else if (pr.kind === 'pad') {
      const [ja, jb] = SEG_JOINTS[pr.seg];
      const a = J[ja];
      const b = J[jb];
      const n = frontNormal(pr.seg, a, b);
      const r = pr.r ?? 8;
      const c = add(lerpV(a, b, pr.t), n, (pr.side === 'front' ? 1 : -1) * (WIDTH[pr.seg] / 2 + r - 1));
      items.push({ k: 'prop', shape: 'circle', c, r, style: 'pad', layer: 'front' });
      points.push(c);
    } else if (pr.kind === 'bar') {
      items.push({ k: 'prop', shape: 'circle', c: pr.at, r: 5, style: 'bar', layer: 'front' });
    }
  }
  return { items, points };
}

function sideGlow(g: SideGlow, J: Record<SideJoint, V>, intensity: number): Drawable[] {
  const [ja, jb] = SEG_JOINTS[g.seg];
  const a = J[ja];
  const b = J[jb];
  const n = frontNormal(g.seg, a, b);
  const w = WIDTH[g.seg];
  const sign = g.side === 'front' ? 1 : -1;
  const off = sign * (w / 2 - w * 0.22);
  const [t0, t1] = g.t ?? [0.1, 0.9];
  const tone = g.tone ?? 'primary';
  const width = w * 0.42 * (tone === 'primary' ? 0.75 + 0.25 * intensity : 0.8);
  return [{ k: 'glow', a: add(lerpV(a, b, t0), n, off), b: add(lerpV(a, b, t1), n, off), w: width, tone }];
}

const dir3 = (l: Limb3, side: 1 | -1) => {
  const p = rad(l.phi);
  const t = rad(l.theta);
  return { x: side * Math.sin(p) * Math.cos(t), y: Math.cos(p), z: Math.sin(p) * Math.sin(t) };
};
const proj = (v: { x: number; y: number; z: number }): V => [v.x, v.y + 0.22 * v.z];

function ik(s: V, target: V, l1: number, l2: number, side: 1 | -1): V {
  const d = sub(target, s);
  const dist = Math.min(len(d), l1 + l2 - 0.5);
  const base = Math.atan2(d[1], d[0]);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
  const c1: V = add(s, [Math.cos(base + a), Math.sin(base + a)], l1);
  const c2: V = add(s, [Math.cos(base - a), Math.sin(base - a)], l1);
  return side * c1[0] > side * c2[0] ? c1 : c2;
}

export function frontFrame(spec: Extract<AnimSpec, { rig: 'front' }>, s: number, intensity: number): Frame {
  const pose: FrontPose = poseAt(spec.path, s);
  const SW = 34;
  const tw = pose.twist;
  const sy = -LEN.torso - pose.shrug;
  const sw = SW * (1 - 0.22 * Math.abs(tw));
  const shR: V = [sw, sy - tw * 6];
  const shL: V = [-sw, sy + tw * 6];
  const hipR: V = [14, 0];
  const hipL: V = [-14, 0];
  const headC: V = [tw * 4, -LEN.torso - LEN.neck - LEN.headR];
  const viewSign = spec.view === 'back' ? -1 : 1;

  type Arm = { sh: V; el: V; wr: V; z: number; side: 1 | -1 };
  const arms: Arm[] = ([1, -1] as const).map((side) => {
    const sh = side === 1 ? shR : shL;
    const ap = side === 1 ? pose.armR : pose.armL ?? pose.armR;
    if (pose.reach) {
      const target: V = [pose.reach[0], sy + pose.reach[1]];
      const el = ik(sh, target, LEN.upperArm, LEN.forearm, side);
      return { sh, el, wr: target, z: 0.6, side };
    }
    const u = dir3(ap.upper, side);
    const f = dir3(ap.fore, side);
    const el = add(sh, proj(u), LEN.upperArm);
    const wr = add(el, proj(f), LEN.forearm);
    return { sh, el, wr, z: (u.z + f.z) * viewSign, side };
  });

  const legs = ([1, -1] as const).map((side) => {
    const hp = side === 1 ? hipR : hipL;
    const lp = side === 1 ? pose.legR : pose.legL ?? pose.legR;
    const th = dir3(lp.thigh, side);
    const sh = dir3(lp.shin, side);
    const knee = add(hp, proj(th), LEN.thigh);
    const ankle = add(knee, proj(sh), LEN.shin);
    return { hp, knee, ankle, side };
  });

  let o: V = [0, 0];
  if (spec.anchor === 'wrist') o = lerpV(arms[0].wr, arms[1].wr, 0.5);
  const T = (v: V): V => sub(v, o);

  const items: Drawable[] = [];
  const points: V[] = [];

  for (const pr of spec.props ?? []) {
    if (pr.kind === 'seat') {
      items.push({ k: 'prop', shape: 'rect', c: T([0, -40]), w: 74, h: 96, rot: 0, layer: 'back' });
      items.push({ k: 'prop', shape: 'rect', c: T([0, 12]), w: 96, h: 12, rot: 0, layer: 'back' });
    }
    if (pr.kind === 'cable-from') {
      const hands = T(arms[0].wr);
      items.push({ k: 'prop', shape: 'line', a: T(pr.from), b: hands, style: 'cable', layer: 'back' });
      items.push({ k: 'prop', shape: 'circle', c: T(pr.from), r: 6, style: 'pulley', layer: 'back' });
      points.push(T(pr.from));
    }
    if (pr.kind === 'pullup-bar') {
      items.push({ k: 'prop', shape: 'line', a: [-90, 0], b: [90, 0], style: 'rail', layer: 'back' });
    }
    if (pr.kind === 'bar' && pr.cable) {
      const mid = T(lerpV(arms[0].wr, arms[1].wr, 0.5));
      items.push({ k: 'prop', shape: 'line', a: mid, b: [mid[0], T([0, -270])[1]], style: 'cable', layer: 'back' });
      items.push({ k: 'prop', shape: 'circle', c: [mid[0], T([0, -270])[1]], r: 6, style: 'pulley', layer: 'back' });
      points.push(T([0, -270]));
    }
  }

  const armItems = (a: Arm, layer: 'far' | 'near'): Drawable[] => [
    { k: 'limb', a: T(a.sh), b: T(a.el), w: WIDTH.upperArm, layer },
    { k: 'limb', a: T(a.el), b: T(a.wr), w: WIDTH.forearm, layer },
    { k: 'limb', a: T(a.wr), b: add(T(a.wr), sub(a.wr, a.el), 0.24), w: WIDTH.hand, layer },
  ];
  for (const a of arms) if (a.z < -0.25) items.push(...armItems(a, 'far'));

  for (const l of legs) {
    items.push({ k: 'limb', a: T(l.hp), b: T(l.knee), w: WIDTH.thigh, layer: 'near' });
    items.push({ k: 'limb', a: T(l.knee), b: T(l.ankle), w: WIDTH.shin, layer: 'near' });
    items.push({ k: 'limb', a: T(l.ankle), b: add(T(l.ankle), [l.side * 6, 8]), w: WIDTH.foot, layer: 'near' });
    points.push(T(l.ankle), T(l.knee));
  }
  items.push({
    k: 'poly',
    layer: 'body',
    pts: [T([shL[0] - 6, shL[1] - 2]), T([shR[0] + 6, shR[1] - 2]), T([shR[0] + 2, shR[1] + 34]), T([18, -40]), T([24, 2]), T([-24, 2]), T([-18, -40]), T([shL[0] - 2, shL[1] + 34])],
  });
  items.push({ k: 'limb', a: T([tw * 2, sy + 2]), b: T([tw * 3, headC[1] + 8]), w: 13, layer: 'body' });
  items.push({ k: 'head', c: T(headC), r: LEN.headR, layer: 'body' });
  points.push(T([headC[0], headC[1] - LEN.headR]));

  for (const a of arms) {
    if (a.z >= -0.25) items.push(...armItems(a, 'near'));
    points.push(T(a.wr), T(a.el));
  }

  for (const g of spec.glow) items.push(...frontGlow(g, { shR, shL, sy, arms, legs, T, intensity, view: spec.view }));

  for (const pr of spec.props ?? []) {
    if (pr.kind === 'dumbbells') for (const a of arms) items.push({ k: 'prop', shape: 'circle', c: add(T(a.wr), sub(a.wr, a.el), 0.12), r: 9, style: 'db', layer: 'front' });
    if (pr.kind === 'handles') for (const a of arms) items.push({ k: 'prop', shape: 'circle', c: add(T(a.wr), sub(a.wr, a.el), 0.12), r: 5, style: 'handle', layer: 'front' });
    if (pr.kind === 'bar') {
      const a = T(arms[0].wr);
      const b = T(arms[1].wr);
      const ext: V = [Math.sign(a[0] - b[0]) * 22, 0];
      items.push({ k: 'prop', shape: 'line', a: add(a, ext), b: sub(b, ext), style: 'bar', layer: 'front' });
    }
    if (pr.kind === 'pullup-bar') items.push({ k: 'prop', shape: 'circle', c: [0, 0], r: 0.1, style: 'bar', layer: 'front' });
    if (pr.kind === 'knee-pads') for (const l of legs) items.push({ k: 'prop', shape: 'circle', c: add(T(l.knee), [l.side * 15, 0]), r: 8, style: 'pad', layer: 'front' });
  }
  return { items, points };
}

function frontGlow(
  g: FrontGlow,
  c: {
    shR: V; shL: V; sy: number; intensity: number; view: 'front' | 'back';
    arms: { sh: V; el: V; wr: V; side: 1 | -1 }[];
    legs: { hp: V; knee: V; side: 1 | -1 }[];
    T: (v: V) => V;
  },
): Drawable[] {
  const tone = g.tone ?? 'primary';
  const out: Drawable[] = [];
  const { T } = c;
  const k = tone === 'primary' ? 0.85 + 0.15 * c.intensity : 0.9;
  const blob = (p: V, rx: number, ry: number, rot = 0) => out.push({ k: 'glowBlob', c: T(p), rx: rx * k, ry: ry * k, rot, tone });
  const sides = [1, -1] as const;
  switch (g.region) {
    case 'delt-side':
      for (const a of c.arms) blob(add(a.sh, [a.side * 5, 3]), 7, 10);
      break;
    case 'delt-front':
      for (const a of c.arms) blob(add(a.sh, [a.side * 0, 5]), 7, 9);
      break;
    case 'delt-rear':
      for (const a of c.arms) blob(add(a.sh, [a.side * 1, 4]), 8, 9);
      break;
    case 'chest':
      for (const s of sides) blob([s * 15, c.sy + 22], 14, 10);
      break;
    case 'traps-upper':
      for (const s of sides) {
        const sh = s === 1 ? c.shR : c.shL;
        out.push({ k: 'glow', a: T([s * 7, c.sy - 10]), b: T([sh[0] - s * 9, sh[1] - 3]), w: 7 * k, tone });
      }
      break;
    case 'traps-mid':
      out.push({ k: 'glowPath', d: diamond(T([0, c.sy + 4]), 15, 50), tone });
      break;
    case 'lats':
      for (const s of sides) {
        const sh = s === 1 ? c.shR : c.shL;
        const p1 = T([sh[0] - s * 4, sh[1] + 14]);
        const p2 = T([s * 21, -30]);
        const p3 = T([s * 8, -26]);
        const p4 = T([s * 10, c.sy + 30]);
        out.push({ k: 'glowPath', d: `M${p1} L${p2} L${p3} L${p4} Z`, tone });
      }
      break;
    case 'abs':
      out.push({ k: 'glowBlob', c: T([0, -44]), rx: 10 * k, ry: 26 * k, rot: 0, tone });
      break;
    case 'obliques':
      for (const s of sides) blob([s * 19, -36], 6, 20);
      break;
    case 'biceps':
    case 'triceps':
      for (const a of c.arms) out.push({ k: 'glow', a: T(lerpV(a.sh, a.el, 0.25)), b: T(lerpV(a.sh, a.el, 0.88)), w: 7 * k, tone });
      break;
    case 'forearm':
      for (const a of c.arms) out.push({ k: 'glow', a: T(lerpV(a.el, a.wr, 0.1)), b: T(lerpV(a.el, a.wr, 0.7)), w: 6 * k, tone });
      break;
    case 'quads':
      for (const l of c.legs) out.push({ k: 'glow', a: T(lerpV(l.hp, l.knee, 0.15)), b: T(lerpV(l.hp, l.knee, 0.9)), w: 9 * k, tone });
      break;
    case 'adductors':
      for (const l of c.legs) {
        const a = add(lerpV(l.hp, l.knee, 0.05), [-l.side * 8, 2]);
        const b = add(lerpV(l.hp, l.knee, 0.85), [-l.side * 8, 0]);
        out.push({ k: 'glow', a: T(a), b: T(b), w: 7 * k, tone });
      }
      break;
    case 'abductors':
      for (const l of c.legs) blob(add(l.hp, [l.side * 13, -4]), 7, 10);
      break;
  }
  return out;
}

function diamond(top: V, w: number, h: number) {
  return `M${top} L${[top[0] + w, top[1] + h * 0.35]} L${[top[0], top[1] + h]} L${[top[0] - w, top[1] + h * 0.35]} Z`;
}

export function frame(spec: AnimSpec, s: number, intensity: number): Frame {
  const f = spec.rig === 'side' ? sideFrame(spec, s, intensity) : frontFrame(spec, s, intensity);
  const ground = spec.rig === 'side' && spec.props?.some((p) => p.kind === 'ground');
  if (ground) {
    const ys = f.items.flatMap((d) => (d.k === 'limb' && d.layer === 'near' ? [d.a[1], d.b[1]] : []));
    f.items.unshift({ k: 'ground', y: Math.max(...ys) + 6 });
  }
  return f;
}

export function bounds(spec: AnimSpec, ratio = 4 / 3, pad = 26): [number, number, number, number] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i <= 20; i++) {
    const f = frame(spec, i / 20, 1);
    for (const [x, y] of f.points) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (const d of f.items) if (d.k === 'ground') maxY = Math.max(maxY, d.y);
  }
  let w = maxX - minX + pad * 2;
  let h = maxY - minY + pad * 2;
  let x = minX - pad;
  let y = minY - pad;
  if (w / h < ratio) {
    const nw = h * ratio;
    x -= (nw - w) / 2;
    w = nw;
  } else {
    const nh = w / ratio;
    y -= (nh - h) / 2;
    h = nh;
  }
  return [x, y, w, h];
}
