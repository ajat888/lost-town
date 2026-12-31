// Penanda lokasi: pedestal batu, cincin emisif berdenyut, pilar, bendera, dan ikon melayang.
import * as THREE from 'three';
import { std } from './materials.js';
import { getTextures } from './textures.js';

const mesh = (geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

export function buildMarker(loc) {
  const T = getTextures();
  const color = loc.color || '#F5C451';
  const id = loc.id;
  const stone = std('mk-stone', { map: T.cobble, color: '#A39A88', roughness: 0.9 });
  const stoneDark = std('mk-stone-dark', { color: '#6B6558', roughness: 0.95 });
  const iron = std('mk-iron', { color: '#2B2F36', roughness: 0.5, metalness: 0.6 });
  const ringMat = std('mk-ring-' + id, { color, emissive: color, emissiveIntensity: 0.8, roughness: 0.35 });
  const clothMat = std('mk-flag-' + id, {
    color,
    emissive: color,
    emissiveIntensity: 0.25,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const iconMat = std('mk-icon-' + id, { color, emissive: color, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.2 });

  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.28, 12), stoneDark);
  base.position.y = 0.14;
  g.add(base);
  const step = mesh(new THREE.CylinderGeometry(0.66, 0.8, 0.2, 12), stone);
  step.position.y = 0.38;
  g.add(step);

  const ring = mesh(new THREE.TorusGeometry(0.74, 0.05, 8, 28), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.5;
  g.add(ring);

  const pillar = mesh(new THREE.BoxGeometry(0.34, 2.0, 0.34), stone);
  pillar.position.y = 1.5;
  g.add(pillar);
  const cap = mesh(new THREE.BoxGeometry(0.5, 0.16, 0.5), stoneDark);
  cap.position.y = 2.55;
  g.add(cap);

  const flag = new THREE.Group();
  flag.position.set(0, 2.62, 0);
  const pole = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), iron);
  pole.position.y = 0.45;
  flag.add(pole);
  const banner = mesh(new THREE.BoxGeometry(0.62, 0.4, 0.03), clothMat);
  banner.position.set(0.33, 0.7, 0);
  flag.add(banner);
  g.add(flag);

  const gem = mesh(new THREE.OctahedronGeometry(0.2, 0), iconMat);
  gem.position.y = 3.25;
  g.add(gem);

  g.position.set(loc.position.x, 0, loc.position.z);
  g.userData = { data: loc, flag, icon: gem, ring: ringMat };
  return g;
}
