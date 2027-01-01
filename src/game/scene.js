// Scene utama: renderer ACES + sRGB + PCFSoft, 3 titik cahaya, fog senja, tanah & jalur, dan orkestrasi dekorasi.
import * as THREE from 'three';
import { std } from './materials.js';
import { getTextures } from './textures.js';
import { addSky, addBackdrop, HORIZON } from './skyline.js';
import { addTownProps } from './props.js';
import { addMarketStalls } from './stalls.js';

// Jalur setapak dari alun-alun ke tiap marker lokasi.
const PATHS = [
  [0, 0, 0, 6],
  [0, 0, -6, -6],
  [0, 0, 6, -4],
  [0, 0, -5, 4],
];

// decor: false di mode kota. Rumah & lapak dekorasi terlihat seperti bangunan pemain, jadi disembunyikan.
export function createScene(canvas, appEl, { decor = true } = {}) {
  let canvasEl = typeof canvas === 'string' ? document.getElementById(canvas) : canvas;
  if (!canvasEl) {
    canvasEl = document.createElement('canvas');
    canvasEl.id = 'scene';
  }
  if (canvasEl.parentElement !== appEl) (appEl || document.body).appendChild(canvasEl);

  const scene = new THREE.Scene();
  scene.background = null;
  scene.fog = new THREE.FogExp2(HORIZON, 0.012);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 160);
  camera.position.set(0.9, 3.0, -5.6);
  camera.lookAt(0, 1.6, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  addLights(scene);
  addSky(scene);
  addBackdrop(scene);
  buildGround(scene);
  if (decor) {
    addTownProps(scene);
    addMarketStalls(scene);
  }

  const clock = new THREE.Clock();
  function start() {
    clock.start();
  }

  return { scene, camera, renderer, clock, start };
}

// Cahaya: hemisphere (langit biru / tanah cokelat), matahari hangat berbayangan, rim dingin dari belakang.
function addLights(scene) {
  scene.add(new THREE.HemisphereLight('#4A6FA5', '#8A6A48', 0.9));

  const sun = new THREE.DirectionalLight('#FFD29D', 2.6);
  sun.position.set(14, 16, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -22;
  sc.right = 22;
  sc.top = 22;
  sc.bottom = -22;
  sc.near = 1;
  sc.far = 70;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const rim = new THREE.DirectionalLight('#7FB3FF', 0.5);
  rim.position.set(-12, 8, -14);
  scene.add(rim);
}

function buildGround(scene) {
  const T = getTextures();
  const groundTex = T.dirt.clone();
  groundTex.repeat.set(40, 40);
  groundTex.needsUpdate = true;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    std('ground', { map: groundTex, color: '#D9BE93', roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const pathMat = std('path', { map: T.dirt, color: '#E8D3A8', roughness: 0.95 });
  for (const [x1, z1, x2, z2] of PATHS) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.4, len + 1.4), pathMat);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = Math.atan2(dx, dz);
    strip.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
    strip.receiveShadow = true;
    scene.add(strip);
  }

  const plazaTex = T.cobble.clone();
  plazaTex.repeat.set(2.5, 2.5);
  plazaTex.needsUpdate = true;
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.8, 0.14, 16),
    std('plaza', { map: plazaTex, color: '#CFC3AE', roughness: 0.9 })
  );
  plaza.position.set(0, 0.07, 0);
  plaza.castShadow = true;
  plaza.receiveShadow = true;
  scene.add(plaza);
}
