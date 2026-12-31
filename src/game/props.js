// Dekorasi kota: rumah bata/plester beratap genteng, pohon berlapis, batu, dan tiang lampu emisif.
import * as THREE from 'three';
import { std } from './materials.js';
import { getTextures } from './textures.js';

const mesh = (geo, mat, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
};

// Prisma atap (gable) dengan UV planar agar tekstur genteng ikut miring.
function prismGeometry(w, h, d) {
  const x = w / 2;
  const z = d / 2;
  const P = [
    -x, 0, z, x, 0, z, 0, h, z,
    x, 0, -z, -x, 0, -z, 0, h, -z,
    -x, 0, -z, -x, 0, z, 0, h, z,
    -x, 0, -z, 0, h, z, 0, h, -z,
    x, 0, z, x, 0, -z, 0, h, -z,
    x, 0, z, 0, h, -z, 0, h, z,
  ];
  const uv = [];
  for (let i = 0; i < P.length; i += 3) {
    uv.push((P[i] / w + P[i + 2] / d) * 1.2 + 0.5, (P[i + 1] / h) * 1.2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

function addHouse(scene, { x, z, w, h, d, rot, wall }) {
  const T = getTextures();
  const g = new THREE.Group();
  const body = mesh(
    new THREE.BoxGeometry(w, h, d),
    std(wall.key, { map: wall.map, color: wall.color, roughness: 0.9 })
  );
  body.position.y = h / 2;
  g.add(body);

  const roof = mesh(
    prismGeometry(w * 1.12, h * 0.55, d * 1.12),
    std('roof-tile', { map: T.roof, roughness: 0.85, side: THREE.DoubleSide })
  );
  roof.position.y = h;
  g.add(roof);

  const door = mesh(new THREE.BoxGeometry(0.5, 0.9, 0.06), std('wood-dark', { color: '#4A2C1A', roughness: 0.8 }), false);
  door.position.set(-w * 0.18, 0.45, d / 2 + 0.03);
  g.add(door);

  const glow = std('win-glow', { color: '#F5C451', emissive: '#F5C451', emissiveIntensity: 0.7 });
  const win = mesh(new THREE.BoxGeometry(0.44, 0.44, 0.06), glow, false);
  win.position.set(w * 0.2, h * 0.6, d / 2 + 0.03);
  g.add(win);

  g.position.set(x, 0, z);
  g.rotation.y = rot;
  scene.add(g);
}

function addTree(scene, x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = mesh(
    new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 1.4 * s, 10),
    std('trunk', { color: '#5B4636', roughness: 0.95 })
  );
  trunk.position.y = 0.7 * s;
  g.add(trunk);

  const dark = std('leaf-dark', { color: '#2F5B3A', roughness: 0.9 });
  const light = std('leaf-light', { color: '#4E8A4B', roughness: 0.9 });
  const blobs = [
    [0, 2.0, 0, 1.0, dark],
    [0.45, 2.35, 0.25, 0.7, light],
    [-0.4, 2.2, -0.2, 0.75, light],
    [0.05, 2.9, 0, 0.6, light],
  ];
  for (const [bx, by, bz, r, m] of blobs) {
    const b = mesh(new THREE.IcosahedronGeometry(r * s, 2), m);
    b.position.set(bx * s, by * s, bz * s);
    g.add(b);
  }
  g.position.set(x, 0, z);
  g.rotation.y = x * 0.7;
  scene.add(g);
  (scene.userData.occluders ||= []).push({ obj: g, x, z, r: 1.6 * s });
}

function addRock(scene, x, z, s) {
  const geo = new THREE.IcosahedronGeometry(s, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.85 + 0.3 * Math.abs(Math.sin(i * 12.9898 + x * 3.1 + z));
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const rock = mesh(geo, std('rock', { color: '#7D7566', roughness: 1 }));
  rock.position.set(x, s * 0.4, z);
  rock.rotation.set(0, x * 1.3, 0);
  scene.add(rock);
}

export function addLamp(scene, x, z, withLight = true) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  const iron = std('iron', { color: '#2B2F36', roughness: 0.5, metalness: 0.6 });
  const pole = mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8), iron);
  pole.position.y = 1.7;
  body.add(pole);
  const arm = mesh(new THREE.BoxGeometry(0.7, 0.09, 0.09), iron);
  arm.position.set(0.3, 3.35, 0);
  body.add(arm);
  const head = mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    std('lamp-glow', { color: '#FFE08A', emissive: '#F5C451', emissiveIntensity: 1.4 }),
    false
  );
  head.position.set(0.62, 3.2, 0);
  body.add(head);
  g.add(body);
  (scene.userData.occluders ||= []).push({ obj: body, x, z, r: 0.5 });
  if (withLight) {
    const light = new THREE.PointLight('#F5C451', 6, 9, 2);
    light.position.set(0.62, 3.1, 0);
    g.add(light);
  }
  g.position.set(x, 0, z);
  scene.add(g);
}

const HOUSES = [
  [-11.5, -10.5, 4.2, 2.8, 3.6, 0.15, 0],
  [11.5, -10.8, 4.8, 3.4, 3.8, -0.2, 1],
  [12.5, 1.5, 3.4, 2.6, 3.4, -Math.PI / 2 + 0.1, 2],
  [-12.5, 1.0, 3.6, 2.4, 3.8, Math.PI / 2 - 0.15, 1],
  [11.0, 9.5, 4.0, 3.0, 3.4, Math.PI + 0.2, 0],
  [-10.5, 10.5, 3.8, 2.6, 3.2, -0.3, 2],
];

const TREES = [
  [-9, 12.5, 1.1],
  [9.5, 12, 0.95],
  [-14, -6, 1.2],
  [14, -7, 1.0],
  [3, -13, 1.15],
  [-4.5, -12, 0.9],
];

const ROCKS = [
  [4.5, 3.2, 0.35],
  [-2.5, 8.2, 0.28],
  [8, 4.5, 0.42],
  [-8, -2.5, 0.3],
  [2.5, -8, 0.36],
];

// Dekorasi di tepi area main (±15); hindari jalur ke marker.
export function addTownProps(scene) {
  const T = getTextures();
  const walls = [
    { key: 'wall-brick', map: T.brick, color: '#FFFFFF' },
    { key: 'wall-plaster', map: T.plaster, color: '#F3E4C7' },
    { key: 'wall-brick-dull', map: T.brick, color: '#C9A38F' },
  ];
  HOUSES.forEach(([x, z, w, h, d, rot, wi]) => addHouse(scene, { x, z, w, h, d, rot, wall: walls[wi] }));
  TREES.forEach(([x, z, s]) => addTree(scene, x, z, s));
  ROCKS.forEach(([x, z, s]) => addRock(scene, x, z, s));
  addLamp(scene, 2.8, 2.6, true);
  addLamp(scene, -3.2, -2.4, true);
  addLamp(scene, -6.8, 8.6, false);
}
