// Pasar: lapak kayu bertenda, gerobak, peti, dan tong di sekitar marker Pasar.
import * as THREE from 'three';
import { std } from './materials.js';
import { getTextures } from './textures.js';

const mesh = (geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

function stall(scene, T, x, z, rot) {
  const g = new THREE.Group();
  const wood = std('stall-wood', { map: T.planks, roughness: 0.85 });
  const dark = std('stall-wood-dark', { color: '#4A2E1B', roughness: 0.85 });
  const cloth = std('stall-awning', { map: T.awning, roughness: 0.9 });

  const counter = mesh(new THREE.BoxGeometry(2.4, 0.9, 0.9), wood);
  counter.position.y = 0.45;
  g.add(counter);
  const top = mesh(new THREE.BoxGeometry(2.6, 0.08, 1.0), dark);
  top.position.y = 0.94;
  g.add(top);

  for (const sx of [-1.1, 1.1]) {
    for (const sz of [-0.45, 0.45]) {
      const post = mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 6), dark);
      post.position.set(sx, 1.2, sz);
      g.add(post);
    }
  }

  const awn = mesh(new THREE.BoxGeometry(2.9, 0.05, 1.8), cloth);
  awn.position.set(0, 2.42, 0);
  awn.rotation.x = 0.12;
  g.add(awn);
  const valance = mesh(new THREE.BoxGeometry(2.9, 0.3, 0.03), cloth);
  valance.position.set(0, 2.2, 0.9);
  g.add(valance);

  const fruit = ['#C2412D', '#7FB069', '#E0A32E'];
  for (let i = 0; i < 6; i++) {
    const f = mesh(new THREE.SphereGeometry(0.1, 10, 8), std('fruit-' + (i % 3), { color: fruit[i % 3], roughness: 0.5 }));
    f.position.set(-0.85 + i * 0.34, 1.07, i % 2 ? 0.18 : -0.18);
    g.add(f);
  }

  g.position.set(x, 0, z);
  g.rotation.y = rot;
  scene.add(g);
}

function cart(scene, T, x, z, rot) {
  const g = new THREE.Group();
  const wood = std('cart-wood', { map: T.planks, roughness: 0.85 });
  const iron = std('iron', { color: '#2B2F36', roughness: 0.5, metalness: 0.6 });

  const bed = mesh(new THREE.BoxGeometry(1.4, 0.5, 0.9), wood);
  bed.position.y = 0.8;
  g.add(bed);
  for (const sz of [-0.5, 0.5]) {
    const wheel = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 14), iron);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(0, 0.36, sz);
    g.add(wheel);
  }
  for (const sz of [-0.3, 0.3]) {
    const handle = mesh(new THREE.BoxGeometry(1.2, 0.06, 0.06), wood);
    handle.position.set(1.3, 0.85, sz);
    g.add(handle);
  }
  const crate = mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), wood);
  crate.position.set(-0.3, 1.2, 0);
  g.add(crate);

  g.position.set(x, 0, z);
  g.rotation.y = rot;
  scene.add(g);
}

function crate(scene, T, x, y, z, rot = 0) {
  const c = mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), std('crate', { map: T.planks, color: '#C9A36E', roughness: 0.9 }));
  c.position.set(x, y, z);
  c.rotation.y = rot;
  scene.add(c);
}

function barrel(scene, x, z) {
  const body = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.95, 12), std('barrel', { color: '#7A4E2D', roughness: 0.8 }));
  body.position.set(x, 0.48, z);
  scene.add(body);
  const band = std('band', { color: '#2B2F36', metalness: 0.6, roughness: 0.4 });
  for (const by of [0.3, 0.68]) {
    const ring = mesh(new THREE.TorusGeometry(0.31, 0.02, 6, 16), band);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, by, z);
    scene.add(ring);
  }
}

export function addMarketStalls(scene) {
  const T = getTextures();
  stall(scene, T, -4.6, 8.8, Math.PI + 0.22);
  stall(scene, T, 4.6, 8.8, Math.PI - 0.22);
  cart(scene, T, 8.6, 6.4, -0.9);
  crate(scene, T, -8.6, 0.35, 7.6, 0.2);
  crate(scene, T, -8.6, 1.05, 7.6, 0.2);
  crate(scene, T, -7.9, 0.35, 8.3, -0.3);
  barrel(scene, -9.3, 9.3);
  barrel(scene, -8.2, 9.8);
}
