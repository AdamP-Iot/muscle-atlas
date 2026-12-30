import { Color, MeshBasicMaterial, Mesh, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// Flat colour per part, no shading and no smoothing, so every pixel says which muscle is on top.
const W = 1200, H = 2800;
const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setClearColor('#000000');
document.body.append(renderer.domElement);
const scene = new Scene();
const span = 1.86;
const camera = new OrthographicCamera((-span * W) / H / 2, (span * W) / H / 2, span / 2, -span / 2, 0.1, 10);

const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/body.glb');
scene.add(gltf.scene);
const names: string[] = [];
const meshes = new Map<string, Mesh>();
gltf.scene.traverse((n) => {
  if (!(n instanceof Mesh)) return;
  const name = (n.material as { name: string }).name;
  names.push(name);
  meshes.set(name, n);
  const i = names.length;
  n.material = new MeshBasicMaterial({ color: new Color().setRGB((i * 7) / 255, (255 - i * 7) / 255, 1, 'srgb') });
});
Object.assign(window, {
  names,
  shoot(back: boolean, hidden: string[]) {
    for (const [name, mesh] of meshes) mesh.visible = !hidden.includes(name);
    camera.position.set(0, 0.9, back ? -5 : 5);
    camera.lookAt(0, 0.9, 0);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  },
});
