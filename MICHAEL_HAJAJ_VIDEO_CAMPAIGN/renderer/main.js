import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from './vendor/RectAreaLightUniformsLib.js';
import { BG, ease, clamp, reseed } from './lib.js';
import { BUILDERS } from './scenes3d.js';

RectAreaLightUniformsLib.init();
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.localClippingEnabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
let S, cur;

function baseScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.environment = env; scene.environmentIntensity = .34;
  const hemi = new THREE.HemisphereLight(0xdfe8f2, 0x2a241c, .55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.1);
  sun.position.set(3.5, 6, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 22 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 3;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x8fb4d8, .7); rim.position.set(-5, 3, -4); scene.add(rim);
  // engineering floor grid + soft ground that only receives shadows
  const grid = new THREE.GridHelper(40, 80, 0x2c3a48, 0x1c2732); grid.position.y = -.085; scene.add(grid);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .35 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.082; ground.receiveShadow = true; scene.add(ground);
  return { scene, hemi, sun, rim, grid };
}

window.initScene = (id, params) => {
  if (S) S.scene.traverse(o => { o.geometry && o.geometry.dispose(); });
  reseed(1234 + id.charCodeAt(1) * 97 + id.charCodeAt(3));
  S = baseScene();
  cur = { params, camera: new THREE.PerspectiveCamera(40, W / H, .05, 80) };
  const r = BUILDERS[id](S) || {};
  cur.update = r.update || (() => {});
  cur.labels = r.labels || [];
  return true;
};

// Camera path: keyframes [p, [position], [target], fov], eased between keys.
function placeCamera(p) {
  const k = cur.params.cam, c = cur.camera;
  let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++;
  const a = k[i], b = k[Math.min(i + 1, k.length - 1)];
  const u = ease((p - a[0]) / Math.max(1e-6, b[0] - a[0]));
  const mix = (x, y) => x.map((v, j) => v + (y[j] - v) * u);
  c.position.fromArray(mix(a[1], b[1]));
  c.fov = a[3] + (b[3] - a[3]) * u; c.updateProjectionMatrix();
  c.lookAt(new THREE.Vector3().fromArray(mix(a[2], b[2])));
  c.updateMatrixWorld();
}

window.renderFrame = (p, t) => {
  placeCamera(clamp(p));
  cur.update(clamp(p), t);
  renderer.render(S.scene, cur.camera);
  const labels = cur.labels.filter(l => p >= l.from && p <= (l.to ?? 1.01)).map(l => {
    const v = new THREE.Vector3().fromArray(l.at).project(cur.camera);
    return { text: l.text, x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, dx: l.dx || 0, dy: l.dy || -90,
      color: l.color || 'gold', a: clamp((p - l.from) / .06) };
  });
  return { img: renderer.domElement.toDataURL('image/jpeg', .94), labels };
};
window.ready = true;
