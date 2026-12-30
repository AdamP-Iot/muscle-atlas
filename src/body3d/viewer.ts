import {
  Box3, Color, DirectionalLight, Group, HalfFloatType, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial,
  MeshDepthMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster,
  RingGeometry, Scene, ShaderMaterial, ShadowMaterial, Spherical, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
  type BufferGeometry, type Matrix4,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { MuscleId } from '../data/types';
import { COVERED_BY, PEEL, SURFACE, VIEW } from './anatomy';
import { flesh, type PartUniforms } from './material';

export type Tone = 'primary' | 'secondary';

export interface ViewerState {
  selected: MuscleId[];
  tones?: Partial<Record<MuscleId, Tone>>;
  /** How much of the body is taken off, from the outside: 0 nothing, .5 down to the deep muscles, 1 bones only. */
  peel?: number;
  /** Colours for the load map. Everything else goes dark. */
  heat?: Partial<Record<MuscleId, string>>;
  /** Share of the width, from the left, that is free for the body. */
  room?: number;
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
  /** Turns by itself, for the load map. */
  spin?: boolean;
  onProgress?(share: number): void;
  onHover?(id: MuscleId | null, x: number, y: number): void;
  onSelect?(id: MuscleId): void;
  onFacing?(azimuth: number): void;
  onAnchor?(x: number, y: number, visible: boolean): void;
}

const LOOK = {
  dark: {
    muscle: '#96352b', other: '#7f3831', tendon: '#c9ad93', bone: '#cfbd9c', rest: '#4a2f2d', restBone: '#6b6259', hover: '#d4553f',
    back: '#0b0a0b', glow: '#3b1d18', floor: .55, primary: '#ff2408', secondary: '#ff9420', heat: 1, env: .62, key: 2.5, rim: 3.4,
  },
  light: {
    muscle: '#b34a3c', other: '#a5574e', tendon: '#e2d3bd', bone: '#e6dac2', rest: '#a89a95', restBone: '#d8d0c4', hover: '#d9614a',
    back: '#d9dedf', glow: '#f3f5f5', floor: .22, primary: '#f01f0c', secondary: '#f08a12', heat: .5, env: 1.05, key: 2.7, rim: 1.5,
  },
};

const CONTEXT = new Set(['bone', 'tendon', 'other']);
const HOME = { target: new Vector3(0, 0.9, 0), distance: 4.25 };
const ORDER = (name: string) => (name === 'bone' ? 0 : SURFACE.includes(name as MuscleId) || name === 'tendon' ? 2 : 1);

interface Source { name: string; geometry: BufferGeometry; matrix: Matrix4; out: Vector3; axis: Vector3 }
let body: Promise<Source[]> | undefined;

/** The file is read once, however many views of the body the page has. */
function load(url: string, onProgress?: (share: number) => void) {
  body ??= (async () => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(url, (e) => e.total && onProgress?.(e.loaded / e.total));
    gltf.scene.updateMatrixWorld(true);
    const found: { name: string; geometry: BufferGeometry; matrix: Matrix4; points: Float32Array }[] = [];
    gltf.scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const geometry = node.geometry as BufferGeometry;
      const shade = geometry.getAttribute('color');
      if (shade) { geometry.setAttribute('shade', shade); geometry.deleteAttribute('color'); }
      const position = geometry.getAttribute('position');
      const p = new Vector3();
      const points = new Float32Array(Math.ceil(position.count / 3) * 3);
      for (let i = 0, n = 0; i < position.count; i += 3, n += 3) p.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld).toArray(points, n);
      found.push({ name: node.parent?.name || node.name, geometry, matrix: node.matrixWorld.clone(), points });
    });
    const bones = found.find((f) => f.name === 'bone')!.points;
    return found.map(({ name, geometry, matrix, points }) => ({ name, geometry, matrix, ...shape(name, points, bones) }));
  })();
  body.catch(() => { body = undefined; });
  return body;
}

/** Which way a muscle leaves the bone it lies on, and which way its fibres run. Measured on the left half. */
function shape(name: string, points: Float32Array, bones: Float32Array) {
  const mid = new Vector3();
  let count = 0;
  for (let i = 0; i < points.length; i += 3) if (points[i] > .002) { mid.x += points[i]; mid.y += points[i + 1]; mid.z += points[i + 2]; count++; }
  mid.divideScalar(count || 1);
  const c = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < points.length; i += 3) {
    if (points[i] <= .002) continue;
    const x = points[i] - mid.x, y = points[i + 1] - mid.y, z = points[i + 2] - mid.z;
    c[0] += x * x; c[1] += x * y; c[2] += x * z; c[3] += y * y; c[4] += y * z; c[5] += z * z;
  }
  const axis = new Vector3(.3, 1, .2);
  for (let i = 0; i < 24; i++) axis.set(c[0] * axis.x + c[1] * axis.y + c[2] * axis.z, c[1] * axis.x + c[3] * axis.y + c[4] * axis.z, c[2] * axis.x + c[4] * axis.y + c[5] * axis.z).normalize();
  const core = new Vector3();
  let near = 0;
  for (let i = 0; i < bones.length; i += 3) {
    if (bones[i] < -.02 || Math.abs(bones[i + 1] - mid.y) > .05 || Math.abs(bones[i] - mid.x) > .11) continue;
    core.x += bones[i]; core.z += bones[i + 2]; near++;
  }
  core.divideScalar(near || 1);
  const out = new Vector3(mid.x - core.x, 0, mid.z - core.z);
  if (out.length() < .004) out.set(0, 0, mid.z >= 0 ? 1 : -1);
  out.normalize().multiplyScalar(name === 'bone' ? 0 : name === 'other' ? .035 : name === 'tendon' ? .16 : ORDER(name) === 2 ? .2 : .1);
  if (name === 'other') { out.x = .03; out.z = 0; }
  if (name === 'tendon') out.set(.12, 0, 0);
  if (name === 'rectus-abdominis' || name === 'erectors') out.x *= .25;
  return { out, axis };
}

/** A dark studio with three soft lamps. It exists only to be reflected. */
function studio(renderer: WebGLRenderer, dark: boolean) {
  const room = new Scene();
  room.background = new Color(dark ? '#0d0b0b' : '#8d9496');
  const lamp = (colour: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  lamp('#fff1e2', dark ? 11 : 9, 3.4, 2.2, -2.6, 4, 3.2);
  lamp('#ff6a4c', dark ? 9 : 2, 1, 6, 5, .5, -2.4);
  lamp('#9fc0ff', dark ? 8 : 4, 1, 6, -5, .5, -2.8);
  lamp('#ffd9c4', dark ? .9 : 3, 5, 3, 3, -1, 5);
  const maker = new PMREMGenerator(renderer);
  const texture = maker.fromScene(room, 0.03).texture;
  maker.dispose();
  return texture;
}

/** The tone mapping lifts pure darks out of the picture. This finds the colour that ends up as the one asked for. */
function plain(colour: string) {
  const c = new Color(colour);
  const low = Math.min(c.r, c.g, c.b);
  if (low < .04) { const lift = Math.sqrt(low / 6.25) - low; c.r += lift; c.g += lift; c.b += lift; }
  return c;
}

export async function createViewer(o: Options): Promise<Viewer> {
  const strong = matchMedia('(pointer: fine)').matches && !o.spin;
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: strong ? 'high-performance' : 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, strong ? 2 : 1.75));
  renderer.shadowMap.enabled = strong;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.05, 30);
  scene.add(camera);
  const sky = new HemisphereLight('#ffe9dc', '#2b0f0c', .35);
  const key = new DirectionalLight('#fff2e6', 2.5);
  const warm = new DirectionalLight('#ff7a5c', 2);
  const cool = new DirectionalLight('#a9c6ff', 2);
  key.castShadow = strong;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -.0006;
  key.shadow.normalBias = .004;
  key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -.75, right: .75, top: 1.05, bottom: -1.05, near: .5, far: 6 });
  scene.add(sky, key, warm, cool, key.target, warm.target, cool.target);

  const sources = await load(o.url, o.onProgress);

  const parts = new Map<string, Part>();
  interface Part {
    mesh: Mesh; paint: MeshStandardMaterial; depth: MeshDepthMaterial; uniforms: PartUniforms; source: Source;
    colour: Color; heat: Color; show: number; opacity: number; light: Vector3;
  }
  const figure = new Group();
  for (const source of sources) {
    const { paint, depth, uniforms } = flesh(source.name);
    const mesh = new Mesh(source.geometry, paint);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(source.matrix);
    mesh.name = source.name;
    mesh.customDepthMaterial = depth;
    mesh.castShadow = mesh.receiveShadow = strong;
    mesh.frustumCulled = false;
    uniforms.uAxis.value.copy(source.axis);
    figure.add(mesh);
    parts.set(source.name, { mesh, paint, depth, uniforms, source, colour: new Color(), heat: new Color(), show: 1, opacity: 1, light: new Vector3(1, 0, 0) });
  }
  scene.add(figure);
  figure.updateMatrixWorld(true);

  // Backdrop and floor.
  const backdrop = new Mesh(new SphereGeometry(12, 32, 16), new ShaderMaterial({
    side: 1, depthWrite: false,
    uniforms: { back: { value: new Color() }, glow: { value: new Color() }, middle: { value: new Vector2(.5, .5) }, size: { value: new Vector2(1, 1) } },
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 back,glow;uniform vec2 middle,size;
      float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5;}
      void main(){vec2 p=gl_FragCoord.xy/size;vec2 d=(p-middle)*vec2(size.x/size.y,1.);d.y*=.8;
      float k=exp(-dot(d,d)*4.2);gl_FragColor=vec4(mix(back,glow,k)+grain(gl_FragCoord.xy)*.002,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }));
  backdrop.renderOrder = -10;
  scene.add(backdrop);
  const ground = new Group();
  const shade = new Mesh(new PlaneGeometry(6, 6), new ShadowMaterial({ opacity: .5 }));
  shade.rotation.x = -Math.PI / 2;
  shade.receiveShadow = true;
  const pool = new Mesh(new PlaneGeometry(1.5, 1.1), new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { k: { value: .5 } },
    vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform float k;void main(){float r=length(v);gl_FragColor=vec4(0.,0.,0.,k*pow(max(0.,1.-r),1.6));}',
  }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = .001;
  const rings = [.42, .62].map((r) => {
    const m = new Mesh(new RingGeometry(r, r + .0022, 160), new MeshBasicMaterial({ transparent: true, opacity: .4 }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = .002;
    return m;
  });
  ground.add(pool, ...rings);
  if (strong) ground.add(shade);
  scene.add(ground);

  let composer: EffectComposer | undefined;
  let bloom: UnrealBloomPass | undefined;
  if (strong) {
    composer = new EffectComposer(renderer, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new Vector2(4, 4), .5, .75, 1);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  const controls = new OrbitControls(camera, o.canvas);
  controls.enablePan = false;
  controls.enableDamping = !o.still;
  controls.dampingFactor = 0.07;
  controls.minDistance = 0.45;
  controls.maxDistance = 6;
  controls.minPolarAngle = MathUtils.degToRad(35);
  controls.maxPolarAngle = MathUtils.degToRad(o.spin ? 90 : 118);
  if (o.spin) { controls.enableZoom = false; controls.minPolarAngle = controls.maxPolarAngle = MathUtils.degToRad(88); }
  // The page must still scroll: vertical swipes and the wheel belong to it, sideways drags turn the body.
  o.canvas.style.touchAction = 'pan-y';
  const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation(); };
  o.canvas.addEventListener('wheel', wheel, { capture: true, passive: true });

  let dark = o.dark;
  let state: ViewerState = { selected: [] };
  let hovered: MuscleId | null = null;
  let frame = 0, alive = true, seen = true, before = 0;
  let width = 1, height = 1, room = 1, roomGoal = 1;
  let peel = 0;
  let intro = o.still || o.spin ? -1 : 0;
  let rest = 0;
  let flight: { from: Spherical; to: Spherical; a: Vector3; b: Vector3; start: number; ms: number } | null = null;
  const goals = new Map<string, { colour: Color; heat: Color; kept: boolean; opacity: number; light: Vector3 }>();
  for (const name of parts.keys()) goals.set(name, { colour: new Color(), heat: new Color(), kept: false, opacity: 1, light: new Vector3(1, 0, 0) });

  const wake = () => { if (!frame && alive && seen) frame = requestAnimationFrame(draw); };

  function repaint(now = false) {
    const look = LOOK[dark ? 'dark' : 'light'];
    const tones = state.tones ?? {};
    const focus = new Set<string>([...state.selected, ...Object.keys(tones)]);
    const glass = new Set<string>(state.selected.length === 1 && !state.peel ? COVERED_BY[state.selected[0]] ?? [] : []);
    for (const [name, goal] of goals) {
      const context = CONTEXT.has(name);
      goal.colour.set(context ? look[name as 'bone' | 'tendon' | 'other'] : look.muscle);
      goal.heat.setRGB(0, 0, 0);
      goal.opacity = 1;
      if (state.heat) {
        const heat = state.heat[name as MuscleId];
        goal.colour.set(name === 'bone' || name === 'tendon' ? look.restBone : look.rest);
        if (heat) { goal.colour.set(heat).multiplyScalar(.75); goal.heat.set(heat).multiplyScalar(look.heat * .85); }
      } else if (focus.size) {
        if (!focus.has(name)) goal.colour.set(name === 'bone' || name === 'tendon' ? look.restBone : look.rest);
        else {
          const second = tones[name as MuscleId] === 'secondary';
          goal.colour.set(second ? look.secondary : look.primary).multiplyScalar(.8);
          goal.heat.set(second ? look.secondary : look.primary).multiplyScalar(look.heat * (second ? .34 : .62));
        }
      }
      if (hovered === name && !focus.has(name)) { goal.colour.set(look.hover); goal.heat.set(look.primary).multiplyScalar(look.heat * .22); }
      if (glass.has(name) && !focus.has(name)) goal.opacity = .1;
      goal.kept = name === 'bone' || focus.has(name);
    }
    if (now || o.still) for (const [name, part] of parts) {
      const goal = goals.get(name)!;
      part.colour.copy(goal.colour); part.heat.copy(goal.heat); part.light.copy(goal.light);
      part.opacity = goal.opacity; part.show = intro === 0 ? 0 : 1;
      apply(part);
    }
    wake();
  }

  function apply(part: Part) {
    const clear = part.opacity < 0.995;
    part.mesh.visible = part.show > .004 && part.opacity > .004;
    part.paint.color.copy(part.colour);
    part.uniforms.uHeat.value.copy(part.heat);
    part.uniforms.uShow.value = part.show;
    part.uniforms.uLight.value.copy(part.light);
    part.paint.opacity = part.opacity;
    part.mesh.castShadow = strong && !clear;
    if (part.paint.transparent !== clear) {
      part.paint.transparent = clear;
      part.paint.depthWrite = !clear;
      part.paint.needsUpdate = true;
    }
  }

  function dress() {
    const look = LOOK[dark ? 'dark' : 'light'];
    const old = scene.environment;
    scene.environment = studio(renderer, dark);
    old?.dispose();
    scene.environmentIntensity = look.env;
    key.intensity = look.key; warm.intensity = look.rim; cool.intensity = look.rim * .8;
    sky.groundColor.set(dark ? '#2b0f0c' : '#a58d84');
    sky.intensity = dark ? .3 : .9;
    const u = (backdrop.material as ShaderMaterial).uniforms;
    u.back.value.copy(plain(look.back)); u.glow.value.copy(plain(look.glow));
    (pool.material as ShaderMaterial).uniforms.k.value = look.floor;
    (shade.material as ShadowMaterial).opacity = dark ? .55 : .2;
    rings.forEach((r) => (r.material as MeshBasicMaterial).color.copy(plain(dark ? '#8c4a3c' : '#aab3b5')));
    if (bloom) { bloom.strength = dark ? .52 : .16; bloom.threshold = dark ? .82 : 1.05; }
  }

  function boxOf(ids: string[], side: boolean) {
    const box = new Box3();
    const p = new Vector3();
    for (const id of ids) {
      const mesh = parts.get(id)?.mesh;
      if (!mesh) continue;
      const pos = mesh.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i += 3) {
        p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        if (!side || p.x > 0.004) box.expandByPoint(p);
      }
    }
    return box;
  }

  function fly(target: Vector3, distance: number, azimuth: number, elevation: number, ms = 1100) {
    const from = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const theta = MathUtils.degToRad(azimuth);
    const turn = MathUtils.euclideanModulo(theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
    const to = new Spherical(distance, MathUtils.degToRad(90 - elevation), from.theta + turn);
    if (o.still || document.hidden) {
      controls.target.copy(target);
      camera.position.setFromSpherical(to).add(target);
      room = roomGoal;
      flight = null;
      wake();
      return;
    }
    flight = { from, to, a: controls.target.clone(), b: target.clone(), start: performance.now(), ms };
    controls.enabled = false;
    wake();
  }

  const shareOf = () => (width < 600 ? 1 : roomGoal) * camera.aspect;

  function fit(box: Box3) {
    const size = box.getSize(new Vector3());
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const tall = size.y / 2 / half;
    const wide = Math.max(size.x, size.z) / 2 / half / shareOf();
    return MathUtils.clamp(Math.max(tall, wide) * 1.75 + size.z / 2, 1.05, HOME.distance);
  }

  function frameSelection() {
    const ids = [...new Set([...state.selected, ...Object.keys(state.tones ?? {}).filter((id) => state.tones?.[id as MuscleId] === 'primary')])] as MuscleId[];
    if (!ids.length || state.heat) return reset();
    const views = ids.map((id) => VIEW[id]);
    const sum = views.reduce((v, [a]) => v.add(new Vector2(Math.cos(MathUtils.degToRad(a)), Math.sin(MathUtils.degToRad(a)))), new Vector2());
    const azimuth = sum.length() > 0.35 * ids.length ? MathUtils.radToDeg(Math.atan2(sum.y, sum.x)) : views[0][0];
    const elevation = views.reduce((n, v) => n + v[1], 0) / views.length;
    const box = boxOf(ids, Math.abs(azimuth) > 32 && Math.abs(azimuth) < 148);
    fly(box.getCenter(new Vector3()), fit(box) * (state.tones ? 1.3 : 1), azimuth, elevation);
  }

  function home() {
    const wide = .78 / Math.max(.2, shareOf());
    return (o.spin ? 3.75 : HOME.distance) * Math.max(width < 600 ? 1.16 : 1, wide);
  }
  function reset() { fly(HOME.target, home(), o.spin ? 0 : -16, 2); }

  function draw(now: number) {
    frame = 0;
    if (!seen || !alive) return;
    const step = Math.min(50, now - before || 16);
    before = now;
    const ease = (ms: number) => (o.still ? 1 : 1 - Math.exp(-step / ms));
    let busy = false;

    if (intro === 0) intro = now;
    const t = intro > 0 ? (now - intro) / 3000 : 2;
    if (t < 1.02) busy = true; else if (intro > 0) intro = -1;

    if (flight) {
      const at = Math.min(1, (performance.now() - flight.start) / flight.ms);
      const e = 1 - Math.pow(1 - at, 4);
      const s = new Spherical(
        MathUtils.lerp(flight.from.radius, flight.to.radius, e),
        MathUtils.lerp(flight.from.phi, flight.to.phi, e),
        MathUtils.lerp(flight.from.theta, flight.to.theta, e),
      );
      controls.target.lerpVectors(flight.a, flight.b, e);
      camera.position.setFromSpherical(s).add(controls.target);
      camera.lookAt(controls.target);
      if (at < 1) busy = true;
      else { flight = null; controls.enabled = true; }
    }
    if (o.spin && !o.still && !dragging && rest < now) {
      const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      s.theta += step * .00032;
      if (!flight) camera.position.setFromSpherical(s).add(controls.target);
      busy = true;
    }
    if (!flight && controls.update()) busy = true;

    const near = (a: number, b: number) => Math.abs(a - b) < .002;
    room = near(room, roomGoal) ? roomGoal : MathUtils.lerp(room, roomGoal, ease(190));
    if (room !== roomGoal) busy = true;
    camera.setViewOffset(width, height, Math.round(width * (1 - room) / 2), 0, width, height);
    const wanted = state.peel ?? 0;
    peel = near(peel, wanted) ? wanted : MathUtils.lerp(peel, wanted, ease(200));
    if (peel !== wanted) busy = true;
    const glassy = [...goals.values()].some((g) => g.opacity < 1);
    // Take light from the state of the body that is on the screen: whole, without the surface, or bare bones.
    const deep = MathUtils.smoothstep(peel, .12, .5), bare = MathUtils.smoothstep(peel, .55, .95);

    for (const [name, part] of parts) {
      const goal = goals.get(name)!;
      const order = ORDER(name);
      const gone = goal.kept ? 0 : MathUtils.clamp((peel - (peelAt.get(name) ?? 2)) / .1, 0, 1);
      let show = 1 - gone, slide = gone * .3;
      goal.light.set((1 - deep) * (glassy ? .25 : 1), (glassy ? .75 * (1 - deep) : 0) + deep * (1 - bare), bare);
      if (t < 1.02) {
        // Bones first, then the deep muscles, then the ones on top, from the feet up.
        const start = [0, .2, .44][order] + (order ? (1 - Math.min(1, mids.get(name)! / 1.8)) * -.08 + .08 : 0);
        const k = MathUtils.clamp((t - start) / (order ? .42 : .3), 0, 1);
        const soft = 1 - Math.pow(1 - k, 3);
        show = Math.min(show, k);
        slide = Math.max(slide, (1 - soft) * 1.25);
      }
      part.show = show;
      part.uniforms.uBurst.value.copy(part.source.out).multiplyScalar(slide);
      const k = ease(120);
      let off = Math.abs(part.colour.r - goal.colour.r) + Math.abs(part.colour.g - goal.colour.g) + Math.abs(part.colour.b - goal.colour.b)
        + Math.abs(part.heat.r - goal.heat.r) + Math.abs(part.heat.g - goal.heat.g) + Math.abs(part.heat.b - goal.heat.b)
        + Math.abs(part.opacity - goal.opacity) + part.light.distanceTo(goal.light) * .5;
      if (off > .006) {
        part.colour.lerp(goal.colour, k); part.heat.lerp(goal.heat, k); part.light.lerp(goal.light, k);
        part.opacity = MathUtils.lerp(part.opacity, goal.opacity, k);
        busy = true;
      } else { part.colour.copy(goal.colour); part.heat.copy(goal.heat); part.light.copy(goal.light); part.opacity = goal.opacity; }
      apply(part);
    }

    const side = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const eye = camera.position.clone().sub(controls.target).normalize();
    const flat = new Vector3(eye.x, 0, eye.z).normalize();
    key.target.position.set(0, .92, 0);
    key.position.copy(key.target.position).addScaledVector(flat, 2).addScaledVector(side, -1.7).add(new Vector3(0, 2.1, 0));
    warm.target.position.copy(key.target.position);
    warm.position.copy(key.target.position).addScaledVector(flat, -1.3).addScaledVector(side, 2.2).add(new Vector3(0, .7, 0));
    cool.target.position.copy(key.target.position);
    cool.position.copy(key.target.position).addScaledVector(flat, -1.5).addScaledVector(side, -2.2).add(new Vector3(0, 1, 0));
    scene.environmentRotation.y = Math.atan2(flat.x, flat.z);
    backdrop.position.copy(camera.position);
    const size = renderer.getDrawingBufferSize(new Vector2());
    const u = (backdrop.material as ShaderMaterial).uniforms;
    u.size.value.copy(size); u.middle.value.set(room / 2, .56);

    if (composer) composer.render(); else renderer.render(scene, camera);
    o.onFacing?.(MathUtils.radToDeg(Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z)));
    if (o.onAnchor) {
      const id = state.selected.length === 1 ? state.selected[0] : undefined;
      if (id) {
        const p = spot(id, eye);
        p.project(camera);
        o.onAnchor((p.x + 1) / 2 * width, (1 - p.y) / 2 * height, t >= 1);
      } else o.onAnchor(0, 0, false);
    }
    if (busy) wake();
  }

  // When each part starts to go, as a share of the slider.
  const peelAt = new Map<string, number>();
  PEEL.forEach((list, half) => list.forEach((name, i) => peelAt.set(name, half * .5 + (i / (list.length - 1)) * .39 + .005)));
  const mids = new Map<string, number>();
  for (const { name } of sources) { const b = boxOf([name], false); mids.set(name, (b.min.y + b.max.y) / 2); }

  /** The point of a muscle that sticks out most towards the reader. */
  const samples = new Map<string, Float32Array>();
  function spot(id: MuscleId, eye: Vector3) {
    let points = samples.get(id);
    if (!points) {
      const { mesh } = parts.get(id)!;
      const pos = mesh.geometry.getAttribute('position');
      const p = new Vector3();
      points = new Float32Array(Math.floor(pos.count / 9) * 3);
      for (let i = 0; i < points.length; i += 3) p.fromBufferAttribute(pos, i * 3).applyMatrix4(mesh.matrixWorld).toArray(points, i);
      samples.set(id, points);
    }
    const mid = new Vector3(0, mids.get(id)!, 0);
    const best = new Vector3();
    const across = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    let score = -Infinity;
    for (let i = 0; i < points.length; i += 3) {
      const k = points[i] * eye.x + (points[i + 1] - mid.y) * eye.y * .2 + points[i + 2] * eye.z - Math.abs(points[i + 1] - mid.y) * .5 - (points[i] * across.x + points[i + 2] * across.z) * .45;
      if (k > score) { score = k; best.fromArray(points, i); }
    }
    return best;
  }

  const ray = new Raycaster();
  const mouse = new Vector2();
  function pick(x: number, y: number): MuscleId | null {
    const r = o.canvas.getBoundingClientRect();
    mouse.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    let best: { name: string; distance: number } | undefined;
    for (const [name, part] of parts) {
      if (part.show < .5 || goals.get(name)!.opacity < .5) continue;
      const hit = ray.intersectObject(part.mesh, false)[0];
      if (hit && (!best || hit.distance < best.distance)) best = { name, distance: hit.distance };
    }
    return best && !CONTEXT.has(best.name) ? (best.name as MuscleId) : null;
  }

  let down: { x: number; y: number } | null = null;
  let dragging = false;
  let queued = 0;
  const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; dragging = true; };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.buttons || queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      const id = pick(e.clientX, e.clientY);
      const r = o.canvas.getBoundingClientRect();
      o.onHover?.(id, e.clientX - r.left, e.clientY - r.top);
      o.canvas.style.cursor = id ? 'pointer' : 'grab';
      if (id !== hovered) { hovered = id; repaint(); }
    });
  };
  const onUp = (e: PointerEvent) => {
    if (e.type === 'pointerup' && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      const id = pick(e.clientX, e.clientY);
      if (id) o.onSelect?.(id);
    }
    down = null;
    dragging = false;
    rest = performance.now() + 2500;
    wake();
  };
  const onLeave = () => { hovered = null; o.onHover?.(null, 0, 0); repaint(); };
  o.canvas.addEventListener('pointerdown', onDown);
  o.canvas.addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  o.canvas.addEventListener('pointerleave', onLeave);
  controls.addEventListener('change', wake);

  let first = true;
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = o.canvas.parentElement!;
    if (!w || !h) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (first) {
      first = false;
      room = roomGoal;
      const still = o.still;
      o.still = true;
      if (state.selected.length || state.tones) frameSelection(); else reset();
      o.still = still;
      if (intro === 0) {
        // Swing round to the front while the body puts itself together.
        const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
        const [radius, theta, phi] = [s.radius, s.theta, s.phi];
        s.set(radius * .82, phi, theta - 1.5);
        camera.position.setFromSpherical(s).add(controls.target);
        fly(controls.target.clone(), radius, MathUtils.radToDeg(theta), 90 - MathUtils.radToDeg(phi), 3600);
      }
    } else if (!state.selected.length && !state.tones && !flight) reset();
    draw(performance.now());
  });
  const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; before = 0; wake(); });
  dress();
  repaint(true);
  resize.observe(o.canvas.parentElement!);
  watch.observe(o.canvas);

  return {
    set(next) {
      const id = (s: ViewerState) => s.selected.join() + '|' + JSON.stringify(s.tones ?? {});
      const moved = id(next) !== id(state);
      const wider = (next.room ?? 1) !== roomGoal;
      state = next;
      roomGoal = next.room ?? 1;
      if (first) room = roomGoal;
      repaint();
      if ((moved || wider) && !first) frameSelection();
    },
    hover(id) { hovered = id; repaint(); },
    look(azimuth) {
      const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      fly(controls.target.clone(), s.radius, azimuth, 2);
    },
    zoom(factor) {
      const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      fly(controls.target.clone(), MathUtils.clamp(s.radius * factor, 0.5, 6), MathUtils.radToDeg(s.theta), 90 - MathUtils.radToDeg(s.phi), 500);
    },
    reset,
    theme(next) { dark = next; dress(); repaint(); },
    dispose() {
      alive = false;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(queued);
      resize.disconnect();
      watch.disconnect();
      controls.dispose();
      o.canvas.removeEventListener('wheel', wheel, { capture: true });
      o.canvas.removeEventListener('pointerdown', onDown);
      o.canvas.removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      o.canvas.removeEventListener('pointerleave', onLeave);
      for (const { paint, depth } of parts.values()) { paint.dispose(); depth.dispose(); }
      composer?.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
