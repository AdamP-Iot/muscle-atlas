import {
  AmbientLight, Box3, Color, DirectionalLight, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera,
  Raycaster, Scene, Spherical, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, NeutralToneMapping,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { MuscleId } from '../data/types';
import { COVERED_BY, SURFACE, VIEW, type Layer } from './anatomy';

export type Tone = 'primary' | 'secondary';

export interface ViewerState {
  selected: MuscleId[];
  tones?: Partial<Record<MuscleId, Tone>>;
  layer: Layer;
}

export interface Viewer {
  set(state: ViewerState): void;
  hover(id: MuscleId | null): void;
  look(azimuth: number): void;
  zoom(factor: number): void;
  reset(): void;
  theme(dark: boolean): void;
  dispose(): void;
}

interface Options {
  canvas: HTMLCanvasElement;
  url: string;
  still: boolean;
  dark: boolean;
  onProgress(share: number): void;
  onHover(id: MuscleId | null, x: number, y: number): void;
  onSelect(id: MuscleId): void;
  onFacing(azimuth: number): void;
}

const PAINT = {
  light: { muscle: '#b7665a', other: '#a8736b', tendon: '#ddd3c0', bone: '#d9cfb9', rest: '#c7bfb8', primary: '#d3212b', secondary: '#e99a3c', hover: '#cf7263' },
  dark: { muscle: '#a85b50', other: '#936460', tendon: '#c4baa8', bone: '#c0b6a2', rest: '#85807e', primary: '#ee3a3f', secondary: '#eea04a', hover: '#c96f61' },
};

const CONTEXT = new Set(['bone', 'tendon', 'other']);
const HOME = { target: new Vector3(0, 0.93, 0), distance: 3.75 };

export async function createViewer(o: Options): Promise<Viewer> {
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.05, 20);
  const rig = new HemisphereLight('#ffffff', '#5b5148', 1.1);
  const key = new DirectionalLight('#fff6ec', 2.6);
  const rim = new DirectionalLight('#cfe0ff', 1.3);
  scene.add(rig, new AmbientLight('#ffffff', 0.25), key, rim, key.target, rim.target);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(o.url, (e) => e.total && o.onProgress(e.loaded / e.total));
  scene.add(gltf.scene);
  scene.updateMatrixWorld(true);

  const parts = new Map<string, { mesh: Mesh; paint: MeshStandardMaterial; colour: Color; opacity: number; goal: Color; goalOpacity: number }>();
  gltf.scene.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const name = (node.material as MeshStandardMaterial).name || node.parent?.name || node.name;
    const paint = new MeshStandardMaterial({ roughness: name === 'bone' ? 0.8 : 0.58, metalness: 0 });
    node.material = paint;
    node.name = name;
    parts.set(name, { mesh: node, paint, colour: paint.color, opacity: 1, goal: new Color(), goalOpacity: 1 });
  });

  const controls = new OrbitControls(camera, o.canvas);
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.enableDamping = !o.still;
  controls.dampingFactor = 0.09;
  controls.minDistance = 0.45;
  controls.maxDistance = 5;
  controls.minPolarAngle = MathUtils.degToRad(35);
  controls.maxPolarAngle = MathUtils.degToRad(130);
  // The page must still scroll: vertical swipes and the wheel belong to it, sideways drags turn the body.
  o.canvas.style.touchAction = 'pan-y';
  const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation(); };
  o.canvas.addEventListener('wheel', wheel, { capture: true, passive: true });

  let dark = o.dark;
  let state: ViewerState = { selected: [], layer: 'surface' };
  let hovered: MuscleId | null = null;
  let frame = 0;
  let alive = true;
  let flight: { from: Spherical; to: Spherical; a: Vector3; b: Vector3; start: number; ms: number } | null = null;

  const wake = () => { if (!frame && alive) frame = requestAnimationFrame(draw); };

  function repaint(now = false) {
    const paint = PAINT[dark ? 'dark' : 'light'];
    const tones = state.tones ?? {};
    const focus = new Set<string>([...state.selected, ...Object.keys(tones)]);
    const glass = new Set<string>(state.selected.length === 1 ? COVERED_BY[state.selected[0]] ?? [] : []);
    if (state.layer !== 'surface') SURFACE.forEach((m) => glass.add(m));
    for (const [name, part] of parts) {
      const context = CONTEXT.has(name);
      let colour = context ? paint[name as 'bone' | 'tendon' | 'other'] : paint.muscle;
      let opacity = 1;
      if (focus.size) {
        if (name === 'other') colour = paint.rest;
        else if (!context && !focus.has(name)) colour = paint.rest;
        else if (tones[name as MuscleId] === 'secondary') colour = paint.secondary;
        else if (focus.has(name)) colour = paint.primary;
      }
      if (hovered === name && !state.selected.includes(name as MuscleId)) colour = paint.hover;
      if (glass.has(name) && !focus.has(name)) opacity = state.layer === 'surface' ? 0.12 : 0;
      if (state.layer === 'bones' && name !== 'bone' && !focus.has(name)) opacity = 0;
      part.goal.set(colour);
      part.goalOpacity = opacity;
      if (now || o.still) { part.colour.copy(part.goal); part.opacity = opacity; apply(part); }
    }
    wake();
  }

  function apply(part: { mesh: Mesh; paint: MeshStandardMaterial; opacity: number }) {
    const clear = part.opacity < 0.995;
    part.mesh.visible = part.opacity > 0.01;
    part.paint.opacity = part.opacity;
    if (part.paint.transparent !== clear) {
      part.paint.transparent = clear;
      part.paint.depthWrite = !clear;
      part.paint.needsUpdate = true;
    }
  }

  function boxOf(ids: string[], side: boolean) {
    const box = new Box3();
    const p = new Vector3();
    for (const id of ids) {
      const mesh = parts.get(id)?.mesh;
      if (!mesh) continue;
      if (!side) { box.expandByObject(mesh); continue; }
      const pos = mesh.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i += 3) {
        p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        if (p.x > 0.004) box.expandByPoint(p);
      }
    }
    return box;
  }

  function fly(target: Vector3, distance: number, azimuth: number, elevation: number) {
    const from = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const theta = MathUtils.degToRad(azimuth);
    const turn = MathUtils.euclideanModulo(theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
    const to = new Spherical(distance, MathUtils.degToRad(90 - elevation), from.theta + turn);
    if (o.still || document.hidden) {
      controls.target.copy(target);
      camera.position.setFromSpherical(to).add(target);
      flight = null;
      wake();
      return;
    }
    flight = { from, to, a: controls.target.clone(), b: target.clone(), start: performance.now(), ms: 650 };
    controls.enabled = false;
    wake();
  }

  function fit(box: Box3) {
    const size = box.getSize(new Vector3());
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const tall = size.y / 2 / half;
    const wide = Math.max(size.x, size.z) / 2 / half / camera.aspect;
    return MathUtils.clamp(Math.max(tall, wide) * 1.5 + size.z / 2, 0.95, HOME.distance);
  }

  function frameSelection() {
    const ids = [...new Set([...state.selected, ...Object.keys(state.tones ?? {}).filter((id) => state.tones?.[id as MuscleId] === 'primary')])] as MuscleId[];
    if (!ids.length) return reset();
    const views = ids.map((id) => VIEW[id]);
    const sum = views.reduce((v, [a]) => v.add(new Vector2(Math.cos(MathUtils.degToRad(a)), Math.sin(MathUtils.degToRad(a)))), new Vector2());
    const azimuth = sum.length() > 0.35 * ids.length ? MathUtils.radToDeg(Math.atan2(sum.y, sum.x)) : views[0][0];
    const elevation = views.reduce((n, v) => n + v[1], 0) / views.length;
    const box = boxOf(ids, Math.abs(azimuth) > 32 && Math.abs(azimuth) < 148);
    fly(box.getCenter(new Vector3()), fit(box), azimuth, elevation);
  }

  function reset() {
    // On a phone the buttons sit above and below the body, so step back a little.
    const room = o.canvas.clientWidth < 600 ? 1.2 : 1;
    fly(HOME.target, HOME.distance * Math.max(room, 0.55 / camera.aspect), 0, 0);
  }

  function draw() {
    frame = 0;
    let busy = false;
    if (flight) {
      const t = Math.min(1, (performance.now() - flight.start) / flight.ms);
      const e = 1 - Math.pow(1 - t, 4);
      const s = new Spherical(
        MathUtils.lerp(flight.from.radius, flight.to.radius, e),
        MathUtils.lerp(flight.from.phi, flight.to.phi, e),
        MathUtils.lerp(flight.from.theta, flight.to.theta, e),
      );
      controls.target.lerpVectors(flight.a, flight.b, e);
      camera.position.setFromSpherical(s).add(controls.target);
      camera.lookAt(controls.target);
      if (t < 1) busy = true;
      else { flight = null; controls.enabled = true; }
    }
    if (!flight && controls.update()) busy = true;
    for (const part of parts.values()) {
      const off = Math.abs(part.opacity - part.goalOpacity);
      const dr = Math.abs(part.colour.r - part.goal.r) + Math.abs(part.colour.g - part.goal.g) + Math.abs(part.colour.b - part.goal.b);
      if (off < 0.004 && dr < 0.004) {
        if (off || dr) { part.colour.copy(part.goal); part.opacity = part.goalOpacity; apply(part); }
        continue;
      }
      part.colour.lerp(part.goal, 0.24);
      part.opacity = MathUtils.lerp(part.opacity, part.goalOpacity, 0.24);
      apply(part);
      busy = true;
    }
    const side = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    key.position.copy(camera.position).addScaledVector(side, -1.6).add(new Vector3(0, 1.7, 0));
    rim.position.copy(camera.position).multiplyScalar(-0.8).addScaledVector(side, 1.2).add(new Vector3(0, 1.2, 0));
    key.target.position.copy(controls.target);
    rim.target.position.copy(controls.target);
    renderer.render(scene, camera);
    o.onFacing(MathUtils.radToDeg(Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z)));
    if (busy) wake();
  }

  const ray = new Raycaster();
  const mouse = new Vector2();
  function pick(x: number, y: number): MuscleId | null {
    const r = o.canvas.getBoundingClientRect();
    mouse.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const solid = [...parts.values()].filter((p) => p.goalOpacity > 0.5).map((p) => p.mesh);
    const hit = ray.intersectObjects(solid, false)[0]?.object.name;
    return hit && !CONTEXT.has(hit) ? (hit as MuscleId) : null;
  }

  let down: { x: number; y: number } | null = null;
  let queued = 0;
  const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.buttons || queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      const id = pick(e.clientX, e.clientY);
      const r = o.canvas.getBoundingClientRect();
      o.onHover(id, e.clientX - r.left, e.clientY - r.top);
      o.canvas.style.cursor = id ? 'pointer' : 'grab';
      if (id !== hovered) { hovered = id; repaint(); }
    });
  };
  const onUp = (e: PointerEvent) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      const id = pick(e.clientX, e.clientY);
      if (id) o.onSelect(id);
    }
    down = null;
  };
  const onLeave = () => { hovered = null; o.onHover(null, 0, 0); repaint(); };
  o.canvas.addEventListener('pointerdown', onDown);
  o.canvas.addEventListener('pointermove', onMove);
  o.canvas.addEventListener('pointerup', onUp);
  o.canvas.addEventListener('pointerleave', onLeave);
  controls.addEventListener('change', wake);

  let first = true;
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = o.canvas.parentElement!;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (first) {
      first = false;
      const still = o.still;
      o.still = true;
      if (state.selected.length || state.tones) frameSelection(); else reset();
      o.still = still;
    }
    wake();
  });
  resize.observe(o.canvas.parentElement!);
  repaint(true);

  return {
    set(next) {
      const key = (s: ViewerState) => s.selected.join() + '|' + JSON.stringify(s.tones ?? {});
      const moved = key(next) !== key(state);
      state = next;
      repaint();
      if (moved && !first) frameSelection();
    },
    hover(id) { hovered = id; repaint(); },
    look(azimuth) {
      const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      fly(controls.target.clone(), s.radius, azimuth, 0);
    },
    zoom(factor) {
      const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      fly(controls.target.clone(), MathUtils.clamp(s.radius * factor, 0.5, 5), MathUtils.radToDeg(s.theta), 90 - MathUtils.radToDeg(s.phi));
    },
    reset,
    theme(next) { dark = next; repaint(); },
    dispose() {
      alive = false;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(queued);
      resize.disconnect();
      controls.dispose();
      o.canvas.removeEventListener('wheel', wheel, { capture: true });
      o.canvas.removeEventListener('pointerdown', onDown);
      o.canvas.removeEventListener('pointermove', onMove);
      o.canvas.removeEventListener('pointerup', onUp);
      o.canvas.removeEventListener('pointerleave', onLeave);
      for (const { mesh, paint } of parts.values()) { mesh.geometry.dispose(); paint.dispose(); }
      renderer.dispose();
    },
  };
}
