import {
  Box3, Color, DirectionalLight, Group, HalfFloatType, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial,
  MeshDepthMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster,
  RingGeometry, Scene, ShaderMaterial, ShadowMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
  type BufferGeometry, type Matrix4,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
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
  /** Null: a click next to the body. */
  onSelect?(id: MuscleId | null): void;
  /** The first time the reader moves the body. */
  onTouched?(): void;
  /** Whether the whole body is in the picture. */
  onWhole?(whole: boolean): void;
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
    mesh.raycast = acceleratedRaycast;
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

  // The body stands on a turntable: sideways turns it, up and down moves along it, and the camera cannot roll or get lost.
  const TILT = [MathUtils.degToRad(o.spin ? 88 : 52), MathUtils.degToRad(o.spin ? 88 : 108)];
  const NEAREST = .5;
  interface Shot { r: number; phi: number; theta: number; at: Vector3 }
  const now: Shot = { r: HOME.distance, phi: MathUtils.degToRad(88), theta: 0, at: HOME.target.clone() };
  const goal: Shot = { ...now, at: now.at.clone() };
  let level = now.phi;
  const place = () => {
    camera.position.setFromSphericalCoords(now.r, now.phi, now.theta).add(now.at);
    camera.lookAt(now.at);
    camera.updateMatrixWorld();
  };
  // One finger up or down scrolls the page, sideways turns the body.
  o.canvas.style.touchAction = 'pan-y';

  let dark = o.dark;
  let state: ViewerState = { selected: [] };
  let hovered: MuscleId | null = null;
  let frame = 0, alive = true, seen = true, before = 0;
  let width = 1, height = 1, room = 1, roomGoal = 1;
  let peel = 0;
  let intro = o.still || o.spin ? -1 : 0;
  let rest = 0;
  let touched = false, wholeBefore = true;
  let clicked = 0;
  let flight: { from: Shot; to: Shot; start: number; ms: number } | null = null;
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

  /** Side 1 is the left half of the body, -1 the right one, 0 both. */
  function boxOf(ids: string[], side: number) {
    const box = new Box3();
    const p = new Vector3();
    for (const id of ids) {
      const mesh = parts.get(id)?.mesh;
      if (!mesh) continue;
      const pos = mesh.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i += 3) {
        p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        if (!side || p.x * side > 0.004) box.expandByPoint(p);
      }
    }
    return box;
  }

  function tell() {
    const whole = goal.r > home() * .93;
    if (whole !== wholeBefore) { wholeBefore = whole; o.onWhole?.(whole); }
  }
  const copy = (to: Shot, from: Shot) => { to.r = from.r; to.phi = from.phi; to.theta = from.theta; to.at.copy(from.at); };

  function fly(target: Vector3, distance: number, azimuth: number, elevation: number, ms = 700) {
    const turn = MathUtils.euclideanModulo(MathUtils.degToRad(azimuth) - now.theta + Math.PI, Math.PI * 2) - Math.PI;
    const to: Shot = { r: distance, phi: MathUtils.degToRad(90 - elevation), theta: now.theta + turn, at: target.clone() };
    level = to.phi;
    copy(goal, to);
    tell();
    if (o.still || document.hidden) {
      copy(now, to);
      room = roomGoal;
      flight = null;
      place();
    } else flight = { from: { ...now, at: now.at.clone() }, to, start: performance.now(), ms };
    wake();
  }

  /** The reader takes over at once, also in the middle of a flight. */
  function grab() {
    if (flight) { flight = null; copy(goal, now); tell(); }
    if (!touched) { touched = true; o.onTouched?.(); }
  }

  const half = () => Math.tan(MathUtils.degToRad(camera.fov / 2));
  /** How far along the body the middle of the picture may go at this distance. */
  function reach(r: number): [number, number] {
    const seen = r * half() * .72;
    return [Math.min(HOME.target.y, seen), Math.max(HOME.target.y, 1.78 - seen)];
  }
  function hold() {
    const [low, high] = reach(goal.r);
    goal.at.set(MathUtils.clamp(goal.at.x, -.5, .5), MathUtils.clamp(goal.at.y, low, high), MathUtils.clamp(goal.at.z, -.25, .25));
    goal.phi = MathUtils.clamp(goal.phi, TILT[0], TILT[1]);
  }

  function turn(px: number) {
    goal.theta -= px * .0079 * MathUtils.clamp(goal.r / HOME.distance, .5, 1);
  }
  /** Up and down: first back to level, then along the body, and a tilt once the end is reached. */
  function lift(px: number) {
    const tilted = goal.phi - level;
    if (tilted * px > 0) {
      const back = Math.sign(px) * Math.min(Math.abs(tilted), Math.abs(px) * .005);
      goal.phi -= back;
      px -= back / .005;
    }
    const step = px * 2 * goal.r * half() / height;
    const [low, high] = reach(goal.r);
    const y = MathUtils.clamp(goal.at.y + step, Math.min(low, goal.at.y), Math.max(high, goal.at.y));
    const rest = step ? 1 - (y - goal.at.y) / step : 0;
    goal.at.y = y;
    goal.phi = MathUtils.clamp(goal.phi - px * rest * .005, TILT[0], TILT[1]);
  }
  /** The point under the cursor stays under it. On the way out the body comes back to the middle. */
  function zoomBy(factor: number, point?: Vector3 | null) {
    const most = home();
    const r = MathUtils.clamp(goal.r * factor, NEAREST, most);
    if (r < goal.r && point) goal.at.lerp(point, 1 - r / goal.r);
    if (r > goal.r) goal.at.lerp(HOME.target, most - goal.r < .01 ? 1 : (r - goal.r) / (most - goal.r));
    goal.r = r;
    hold();
    tell();
    wake();
  }

  const shareOf = () => (width < 600 ? 1 : roomGoal) * camera.aspect;

  function fit(box: Box3) {
    const size = box.getSize(new Vector3());
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const tall = size.y / 2 / half;
    const wide = Math.max(size.x, size.z) / 2 / half / shareOf();
    return MathUtils.clamp(Math.max(tall, wide) * 1.9 + size.z / 2, 1.3, HOME.distance);
  }

  function frameSelection() {
    const ids = [...new Set([...state.selected, ...Object.keys(state.tones ?? {}).filter((id) => state.tones?.[id as MuscleId] === 'primary')])] as MuscleId[];
    if (!ids.length || state.heat) return reset();
    const views = ids.map((id) => VIEW[id]);
    const sum = views.reduce((v, [a]) => v.add(new Vector2(Math.cos(MathUtils.degToRad(a)), Math.sin(MathUtils.degToRad(a)))), new Vector2());
    const azimuth = sum.length() > 0.35 * ids.length ? MathUtils.radToDeg(Math.atan2(sum.y, sum.x)) : views[0][0];
    const elevation = views.reduce((n, v) => n + v[1], 0) / views.length;
    // The half that was clicked, or the one the camera is nearer to.
    const facing = Math.sin(now.theta);
    const half = clicked || (Math.abs(facing) > .2 ? Math.sign(facing) : 1);
    clicked = 0;
    const box = boxOf(ids, Math.abs(azimuth) > 32 && Math.abs(azimuth) < 148 ? half : 0);
    // No need to turn when the muscle can be seen well from here.
    const from = MathUtils.radToDeg(now.theta);
    const off = Math.abs(MathUtils.euclideanModulo(azimuth * half - from + 180, 360) - 180);
    fly(box.getCenter(new Vector3()), fit(box) * (state.tones ? 1.3 : 1), off < 25 && !first ? from : azimuth * half, elevation);
  }

  function home() {
    const wide = .78 / Math.max(.2, shareOf());
    return (o.spin ? 3.75 : HOME.distance) * Math.max(width < 600 ? 1.16 : 1, wide);
  }
  function reset() { fly(HOME.target, home(), o.spin ? 0 : -16, 2); }

  function draw(time: number) {
    frame = 0;
    if (!seen || !alive) return;
    const step = Math.min(50, time - before || 16);
    before = time;
    const ease = (ms: number) => (o.still ? 1 : 1 - Math.exp(-step / ms));
    let busy = false;

    if (intro === 0) intro = time;
    const t = intro > 0 ? (time - intro) / 3000 : 2;
    if (t < 1.02) busy = true; else if (intro > 0) intro = -1;

    if (flight) {
      const at = Math.min(1, (performance.now() - flight.start) / flight.ms);
      const e = 1 - Math.pow(1 - at, 4);
      now.r = MathUtils.lerp(flight.from.r, flight.to.r, e);
      now.phi = MathUtils.lerp(flight.from.phi, flight.to.phi, e);
      now.theta = MathUtils.lerp(flight.from.theta, flight.to.theta, e);
      now.at.lerpVectors(flight.from.at, flight.to.at, e);
      if (at < 1) busy = true; else flight = null;
    } else {
      if (o.spin && !o.still && !fingers.size && rest < time) { goal.theta += step * .00032; busy = true; }
      const k = ease(fingers.size ? 45 : 110);
      const off = Math.abs(goal.r - now.r) + Math.abs(goal.phi - now.phi) + Math.abs(goal.theta - now.theta) + goal.at.distanceTo(now.at);
      if (off < .0008) copy(now, goal);
      else {
        now.r = MathUtils.lerp(now.r, goal.r, k); now.phi = MathUtils.lerp(now.phi, goal.phi, k); now.theta = MathUtils.lerp(now.theta, goal.theta, k);
        now.at.lerp(goal.at, k);
        busy = true;
      }
    }
    place();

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
      const want = goals.get(name)!;
      const order = ORDER(name);
      const gone = want.kept ? 0 : MathUtils.clamp((peel - (peelAt.get(name) ?? 2)) / .1, 0, 1);
      let show = 1 - gone, slide = gone * .3;
      want.light.set((1 - deep) * (glassy ? .25 : 1), (glassy ? .75 * (1 - deep) : 0) + deep * (1 - bare), bare);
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
      let off = Math.abs(part.colour.r - want.colour.r) + Math.abs(part.colour.g - want.colour.g) + Math.abs(part.colour.b - want.colour.b)
        + Math.abs(part.heat.r - want.heat.r) + Math.abs(part.heat.g - want.heat.g) + Math.abs(part.heat.b - want.heat.b)
        + Math.abs(part.opacity - want.opacity) + part.light.distanceTo(want.light) * .5;
      if (off > .006) {
        part.colour.lerp(want.colour, k); part.heat.lerp(want.heat, k); part.light.lerp(want.light, k);
        part.opacity = MathUtils.lerp(part.opacity, want.opacity, k);
        busy = true;
      } else { part.colour.copy(want.colour); part.heat.copy(want.heat); part.light.copy(want.light); part.opacity = want.opacity; }
      apply(part);
    }

    const side = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const eye = camera.position.clone().sub(now.at).normalize();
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
    o.onFacing?.(MathUtils.radToDeg(Math.atan2(Math.sin(now.theta), Math.cos(now.theta))));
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
  const boxes = new Map<string, Box3>();
  for (const { name } of sources) { const b = boxOf([name], 0); mids.set(name, (b.min.y + b.max.y) / 2); boxes.set(name, b.expandByScalar(.004)); }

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
  ray.firstHitOnly = true;
  const mouse = new Vector2();
  function cast(x: number, y: number) {
    const r = o.canvas.getBoundingClientRect();
    mouse.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    let best: { name: string; distance: number; point: Vector3 } | undefined;
    for (const [name, part] of parts) {
      if (part.show < .5 || goals.get(name)!.opacity < .5) continue;
      if (!ray.ray.intersectsBox(boxes.get(name)!)) continue;
      part.mesh.geometry.boundsTree ??= new MeshBVH(part.mesh.geometry);
      const hit = ray.intersectObject(part.mesh, false)[0];
      if (hit && (!best || hit.distance < best.distance)) best = { name, distance: hit.distance, point: hit.point };
    }
    return best;
  }
  /** The muscle under the cursor. A finger covers more, so around it the nearest muscle counts too. */
  function pick(x: number, y: number, around = 0): { id: MuscleId | null; body: boolean; half: number } {
    const hit = cast(x, y);
    if (hit && !CONTEXT.has(hit.name)) return { id: hit.name as MuscleId, body: true, half: Math.sign(hit.point.x) };
    for (const r of around ? [around / 2, around] : []) {
      const votes = new Map<string, number>();
      let half = 0;
      for (let i = 0; i < 8; i++) {
        const near = cast(x + Math.cos(i * Math.PI / 4) * r, y + Math.sin(i * Math.PI / 4) * r);
        if (near && !CONTEXT.has(near.name)) { votes.set(near.name, (votes.get(near.name) ?? 0) + 1); half += near.point.x; }
      }
      const [most] = [...votes].sort((a, b) => b[1] - a[1]);
      if (most) return { id: most[0] as MuscleId, body: true, half: Math.sign(half) };
    }
    return { id: null, body: !!hit, half: 0 };
  }

  const fingers = new Map<number, { x: number; y: number }>();
  let down: { x: number; y: number; at: number } | null = null;
  let speed = 0, moved = 0;
  let pinch: { gap: number; x: number; y: number; point: Vector3 | null } | null = null;
  let queued = 0;
  const middle = () => {
    const [a, b] = [...fingers.values()];
    return { gap: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const onDown = (e: PointerEvent) => {
    if (e.button > 0) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    down = fingers.size === 1 ? { x: e.clientX, y: e.clientY, at: performance.now() } : null;
    speed = 0;
    if (e.pointerType === 'mouse') o.canvas.setPointerCapture(e.pointerId);
    if (fingers.size === 2 && !o.spin) { const m = middle(); pinch = { ...m, point: cast(m.x, m.y)?.point ?? null }; }
  };
  const onMove = (e: PointerEvent) => {
    const last = fingers.get(e.pointerId);
    if (last) {
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      // Below this it may still be a click or a tap.
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < (e.pointerType === 'mouse' ? 4 : 10)) return;
      if (down) o.onHover?.(null, 0, 0);
      down = null;
      last.x = e.clientX; last.y = e.clientY;
      engaged = true;
      grab();
      if (pinch && fingers.size === 2) {
        const m = middle();
        zoomBy(pinch.gap / Math.max(20, m.gap), pinch.point);
        lift(m.y - pinch.y);
        goal.at.addScaledVector(new Vector3().setFromMatrixColumn(camera.matrixWorld, 0), -(m.x - pinch.x) * 2 * goal.r * half() / height);
        hold();
        Object.assign(pinch, m);
      } else if (fingers.size === 1) {
        turn(dx);
        if (e.pointerType === 'mouse' && !o.spin) lift(dy);
        const t = performance.now();
        speed = MathUtils.lerp(speed, dx / Math.max(8, t - moved), .5);
        moved = t;
      }
      wake();
      return;
    }
    if (e.pointerType !== 'mouse' || e.buttons || queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      const { id } = pick(e.clientX, e.clientY);
      const r = o.canvas.getBoundingClientRect();
      o.onHover?.(id, e.clientX - r.left, e.clientY - r.top);
      o.canvas.style.cursor = id ? 'pointer' : 'grab';
      if (id !== hovered) { hovered = id; repaint(); }
    });
  };
  const onUp = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && down) {
      const { id, body, half } = pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : 18);
      // After a click people read on, so the wheel goes back to the page.
      engaged = false;
      if (id) {
        clicked = half;
        if (state.selected.length === 1 && state.selected[0] === id) frameSelection(); else o.onSelect?.(id);
      } else if (!body) o.onSelect?.(null);
    } else if (!fingers.size && !pinch && !o.still && performance.now() - moved < 60) turn(MathUtils.clamp(speed, -2, 2) * 130);
    if (fingers.size < 2) pinch = null;
    down = null;
    rest = performance.now() + 2500;
    wake();
  };
  const onLeave = () => { engaged = false; if (!hovered) return; hovered = null; o.onHover?.(null, 0, 0); repaint(); };
  // Two fingers belong to the body, one finger up or down to the page.
  const onTouch = (e: TouchEvent) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };

  // The wheel zooms once the reader works with the body, or where the page has nowhere to scroll anyway. Zoomed all the way out it scrolls the page.
  let engaged = false, lastWheel = 0, scrolls = false;
  let under: Vector3 | null = null;
  const onWheel = (e: WheelEvent) => {
    if (o.spin) return;
    const time = performance.now();
    const fresh = time - lastWheel > 220;
    lastWheel = time;
    const pixels = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 300 : 1);
    if (fresh) {
      under = cast(e.clientX, e.clientY)?.point ?? null;
      const whole = goal.r > home() * .99;
      scrolls = !(e.ctrlKey || e.metaKey) && (pixels > 0 ? whole || !engaged : !engaged && (scrollY > 4 || !under));
    }
    if (scrolls) return;
    e.preventDefault();
    engaged = true;
    grab();
    zoomBy(Math.exp(MathUtils.clamp(pixels, -120, 120) * (e.ctrlKey ? .008 : .0022)), under);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      ArrowLeft: () => turn(-50), ArrowRight: () => turn(50), ArrowUp: () => lift(60), ArrowDown: () => lift(-60),
      '+': () => zoomBy(.8), '=': () => zoomBy(.8), '-': () => zoomBy(1.25), '0': reset, Home: reset, Escape: () => o.onSelect?.(null),
    };
    if (!act[e.key]) return;
    e.preventDefault();
    grab();
    act[e.key]();
    wake();
  };
  o.canvas.addEventListener('pointerdown', onDown);
  o.canvas.addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  o.canvas.addEventListener('pointerleave', onLeave);
  o.canvas.addEventListener('touchstart', onTouch, { passive: false });
  o.canvas.addEventListener('touchmove', onTouch, { passive: false });
  o.canvas.addEventListener('wheel', onWheel, { passive: false });
  o.canvas.addEventListener('keydown', onKey);

  // Search trees for the picking, one part at a time so that nothing stutters.
  const later = [...parts.values()];
  const grow = () => {
    const part = later.pop();
    if (!part || !alive) return;
    part.mesh.geometry.boundsTree ??= new MeshBVH(part.mesh.geometry);
    setTimeout(grow, 30);
  };
  if (!o.spin) setTimeout(grow, o.still ? 0 : 3000);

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
        const end: Shot = { ...now, at: now.at.clone() };
        now.r *= .82; now.theta -= 1.5;
        place();
        fly(end.at, end.r, MathUtils.radToDeg(end.theta), 90 - MathUtils.radToDeg(end.phi), 2600);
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
      const from = Math.sin(goal.theta);
      // From the side: the nearer one, and the other one on the second press.
      const half = azimuth !== 90 ? 1 : Math.abs(from) > .87 ? -Math.sign(from) : Math.sign(from) || 1;
      const at = goal.at.clone();
      if (!state.selected.length) at.x = at.z = 0;
      fly(at, goal.r, azimuth * half, 2, 600);
    },
    zoom(factor) { grab(); zoomBy(factor); },
    reset,
    theme(next) { dark = next; dress(); repaint(); },
    dispose() {
      alive = false;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(queued);
      resize.disconnect();
      watch.disconnect();
      o.canvas.removeEventListener('touchstart', onTouch);
      o.canvas.removeEventListener('touchmove', onTouch);
      o.canvas.removeEventListener('wheel', onWheel);
      o.canvas.removeEventListener('keydown', onKey);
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
