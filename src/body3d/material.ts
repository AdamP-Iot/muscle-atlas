import { Color, DoubleSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, Vector3 } from 'three';

/** What one part of the body can do on its own: slide out, grow in, glow, and know its light. */
export interface PartUniforms {
  uBurst: { value: Vector3 };
  uShow: { value: number };
  uLight: { value: Vector3 };
  uAxis: { value: Vector3 };
  uFibre: { value: number };
  uHeat: { value: Color };
}

// The body is mirrored, so sideways offsets change direction across the middle without tearing the skin there.
const PLACE = `
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  vAt = (modelMatrix * vec4(transformed, 1.0)).xyz;
  mvPosition.xyz += mat3(viewMatrix) * vec3(uBurst.x * clamp(vAt.x / .03, -1., 1.), uBurst.yz);
  gl_Position = projectionMatrix * mvPosition;`;
const NOISE = `
  float hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;
const GROW = `
  float edge = 0.;
  if (uShow < .999) {
    float grain = noise3(vAt * 70.) * .55 + noise3(vAt * 19.) * .45;
    float line = uShow * 1.25 - .12;
    if (grain > line) discard;
    edge = 1. - smoothstep(0., .09, line - grain);
  }`;

export function flesh(name: string): { paint: MeshStandardMaterial; depth: MeshDepthMaterial; uniforms: PartUniforms } {
  const uniforms: PartUniforms = {
    uBurst: { value: new Vector3() },
    uShow: { value: 0 },
    uLight: { value: new Vector3(1, 0, 0) },
    uAxis: { value: new Vector3(0, 1, 0) },
    uFibre: { value: name === 'bone' ? 0 : name === 'tendon' ? .55 : 1 },
    uHeat: { value: new Color(0, 0, 0) },
  };
  const paint = new MeshStandardMaterial({ roughness: name === 'bone' ? .62 : name === 'tendon' ? .5 : .43, metalness: 0 });
  if (name === 'obliques') paint.side = DoubleSide;
  paint.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 shade; uniform vec3 uBurst; varying vec3 vAt; varying vec3 vShade;')
      .replace('#include <project_vertex>', PLACE + '\n  vShade = shade.rgb;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uShow, uFibre; uniform vec3 uLight, uAxis, uHeat; varying vec3 vAt; varying vec3 vShade;${NOISE}`)
      .replace('#include <map_fragment>', `${GROW}
        vec3 at = vec3(abs(vAt.x), vAt.yz);
        float along = dot(at, uAxis); vec3 across = at - uAxis * along;
        float pixel = length(fwidth(vAt));
        float fine = noise3(across * 620. + uAxis * along * 22.) , broad = noise3(across * 210. + uAxis * along * 9.);
        float strands = mix(.5, fine, 1. - smoothstep(.0005, .0015, pixel)) * .55 + mix(.5, broad, 1. - smoothstep(.0016, .005, pixel)) * .45;
        diffuseColor.rgb *= mix(1., .58 + .84 * strands, uFibre);`)
      .replace('#include <normal_fragment_maps>', `
        if (uFibre > 0.) {
          vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1), rise = strands * .0011 * uFibre;
          vec3 slope = sign(det) * (dFdx(rise) * r1 + dFdy(rise) * r2);
          normal = normalize(abs(det) * normal - slope);
        }`)
      .replace('#include <aomap_fragment>', `
        float open = clamp(dot(vShade, uLight), 0., 1.);
        vec3 soak = pow(vec3(open), vec3(.92, 1.3, 1.36));
        float direct = smoothstep(.02, .5, open);
        reflectedLight.indirectDiffuse *= soak;
        reflectedLight.indirectSpecular *= open * open;
        reflectedLight.directDiffuse *= mix(vec3(.3, .17, .16), vec3(1.), direct);
        reflectedLight.directSpecular *= direct;
        // Heat looks like it comes from inside: strongest where the surface faces you, streaked by the fibres.
        float face = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
        totalEmissiveRadiance += uHeat * (.35 + .65 * face) * (.45 + 1.1 * strands * strands * 1.7) * mix(.42, 1., open);
        totalEmissiveRadiance += vec3(1., .3, .1) * edge * 2.4;`);
  };
  paint.customProgramCacheKey = () => 'flesh';
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBurst; varying vec3 vAt;')
      .replace('#include <project_vertex>', PLACE);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uShow; varying vec3 vAt;${NOISE}`)
      .replace('#include <map_fragment>', GROW);
  };
  depth.customProgramCacheKey = () => 'flesh-depth';
  return { paint, depth, uniforms };
}
