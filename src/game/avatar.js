// Avatar humanoid stylized: kepala + rambut, jaket bata dengan aksen cyan/emas, celana, sepatu, tas.
// Pivot kaki di pinggul dan lengan di bahu agar ayunan jalan natural.
import * as THREE from 'three';
import { std } from './materials.js';

const mesh = (geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

function makeLeg(side, M) {
  const g = new THREE.Group();
  g.position.set(side * 0.13, 0.82, 0);
  const leg = mesh(new THREE.CapsuleGeometry(0.11, 0.5, 6, 14), M.pants);
  leg.position.y = -0.36;
  const shoe = mesh(new THREE.SphereGeometry(0.11, 14, 10), M.shoe);
  shoe.scale.set(0.9, 0.62, 1.45);
  shoe.position.set(0, -0.76, 0.06);
  g.add(leg, shoe);
  return g;
}

function makeArm(side, M) {
  const g = new THREE.Group();
  g.position.set(side * 0.27, 1.4, 0);
  const joint = mesh(new THREE.SphereGeometry(0.09, 12, 10), M.jacket);
  const sleeve = mesh(new THREE.CapsuleGeometry(0.075, 0.3, 6, 12), M.jacket);
  sleeve.position.y = -0.23;
  const cuff = mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.05, 10), M.accent);
  cuff.position.y = -0.4;
  const hand = mesh(new THREE.SphereGeometry(0.07, 12, 10), M.skin);
  hand.position.y = -0.5;
  g.add(joint, sleeve, cuff, hand);
  return g;
}

export function buildAvatar() {
  const M = {
    skin: std('av-skin', { color: '#D9A77C', roughness: 0.6 }),
    hair: std('av-hair', { color: '#2B1D16', roughness: 0.8 }),
    jacket: std('av-jacket', { color: '#A65D45', roughness: 0.7 }),
    shirt: std('av-shirt', { color: '#F4EDE0', roughness: 0.8 }),
    pants: std('av-pants', { color: '#3A4A6B', roughness: 0.85 }),
    shoe: std('av-shoe', { color: '#14110F', roughness: 0.5 }),
    belt: std('av-belt', { color: '#C98F1E', roughness: 0.4, metalness: 0.6 }),
    accent: std('av-accent', { color: '#38BDF8', roughness: 0.3, emissive: '#38BDF8', emissiveIntensity: 0.25 }),
    gold: std('av-gold', { color: '#F5C451', roughness: 0.3, metalness: 0.7 }),
    bag: std('av-bag', { color: '#3B4A3A', roughness: 0.9 }),
    ink: std('av-ink', { color: '#14110F', roughness: 0.8 }),
  };

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = mesh(new THREE.CapsuleGeometry(0.22, 0.32, 10, 20), M.jacket);
  torso.position.y = 1.12;
  torso.scale.set(1.05, 1, 0.85);
  const shirt = mesh(new THREE.BoxGeometry(0.2, 0.3, 0.04), M.shirt);
  shirt.position.set(0, 1.2, 0.19);
  const emblem = mesh(new THREE.OctahedronGeometry(0.045, 0), M.gold);
  emblem.position.set(-0.09, 1.3, 0.2);
  const belt = mesh(new THREE.BoxGeometry(0.44, 0.07, 0.3), M.belt);
  belt.position.y = 0.84;
  const buckle = mesh(new THREE.BoxGeometry(0.07, 0.06, 0.02), M.gold);
  buckle.position.set(0, 0.84, 0.16);
  const bag = mesh(new THREE.BoxGeometry(0.34, 0.42, 0.14), M.bag);
  bag.position.set(0, 1.16, -0.22);
  const neck = mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 8), M.skin);
  neck.position.y = 1.5;

  const head = new THREE.Group();
  head.position.y = 1.66;
  const face = mesh(new THREE.SphereGeometry(0.21, 20, 16), M.skin);
  face.scale.set(0.95, 1.05, 1);
  const hair = mesh(new THREE.SphereGeometry(0.22, 18, 14), M.hair);
  hair.scale.set(1.02, 0.6, 1.06);
  hair.position.y = 0.1;
  const eyeL = mesh(new THREE.BoxGeometry(0.04, 0.045, 0.02), M.ink);
  eyeL.position.set(-0.07, 0.01, 0.185);
  const eyeR = mesh(new THREE.BoxGeometry(0.04, 0.045, 0.02), M.ink);
  eyeR.position.set(0.07, 0.01, 0.185);
  head.add(face, hair, eyeL, eyeR);

  const armL = makeArm(-1, M);
  const armR = makeArm(1, M);
  body.add(torso, shirt, emblem, belt, buckle, bag, neck, head, armL, armR);

  const legL = makeLeg(-1, M);
  const legR = makeLeg(1, M);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 16),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.25, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  root.add(legL, legR, shadow);

  root.userData.parts = { body, torso, head, legL, legR, armL, armR };
  return root;
}
