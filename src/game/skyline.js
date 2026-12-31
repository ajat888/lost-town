// Langit senja (dome gradien) + siluet kota dan pepohonan di kejauhan agar horizon tidak kosong.
import * as THREE from 'three';
import { std } from './materials.js';

export const HORIZON = '#E9A46A';
const ZENITH = '#1B2A44';

export function addSky(scene) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(ZENITH) },
      horizon: { value: new THREE.Color(HORIZON) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top;
      uniform vec3 horizon;
      varying vec3 vDir;
      void main() {
        float t = smoothstep(0.0, 0.55, vDir.y);
        gl_FragColor = vec4(mix(horizon, top, t), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 24, 16), mat);
  dome.renderOrder = -1;
  scene.add(dome);
}

export function addBackdrop(scene) {
  const bldg = std('bd-bldg', { color: '#3A3550', roughness: 1 });
  const tree = std('bd-tree', { color: '#26423A', roughness: 1 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 42 + ((i * 37) % 11);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (i % 3 === 0) {
      const w = 5 + (i % 4);
      const h = 9 + ((i * 5) % 9);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), bldg);
      b.position.set(x, h / 2, z);
      b.rotation.y = -a;
      scene.add(b);
    } else {
      const t = new THREE.Mesh(new THREE.SphereGeometry(3.5 + (i % 3), 10, 8), tree);
      t.position.set(x, 3.5, z);
      t.scale.y = 1.4;
      scene.add(t);
    }
  }
}
