// Mesh bangunan low-poly (three.js): kerangka saat dibangun, bangunan utuh saat selesai.
// Dekorasi prosedural; model GLB belum ada (fase 2, PRD §6.1). Bahan dari cache std().
import * as THREE from 'three';
import { std } from './materials.js';

const SIZE = 1.6;
let geo = null;

function geometries() {
  if (!geo) {
    geo = {
      body: new THREE.BoxGeometry(SIZE, 1.3, SIZE),
      roof: new THREE.CylinderGeometry(0, SIZE * 0.8, 0.9, 4),
      door: new THREE.BoxGeometry(0.35, 0.6, 0.05),
      frame: new THREE.BoxGeometry(SIZE + 0.1, 0.08, SIZE + 0.1),
    };
  }
  return geo;
}

// Kerangka selama konstruksi: bingkai kayu dan blok transparan.
export function makeScaffold(def) {
  const g = new THREE.Group();
  const G = geometries();
  const frame = new THREE.Mesh(G.frame, std('scaffold-frame', { color: '#8B6A45' }));
  const block = new THREE.Mesh(
    G.body,
    std('scaffold', { color: '#D8C7A8', transparent: true, opacity: 0.45, depthWrite: false })
  );
  block.position.y = 0.65;
  frame.position.y = 0.04;
  g.add(block, frame);
  g.userData.kind = 'scaffold';
  return g;
}

// Bangunan utuh: badan berwarna tipe, atap limas, dan pintu.
export function makeBuilding(def) {
  const g = new THREE.Group();
  const G = geometries();
  const body = new THREE.Mesh(G.body, std(`body-${def.id}`, { color: def.color }));
  body.position.y = 0.65;
  body.castShadow = true;
  body.receiveShadow = true;
  const roof = new THREE.Mesh(G.roof, std('roof', { color: '#7A4B3A' }));
  roof.position.y = 1.3 + 0.45;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  const door = new THREE.Mesh(G.door, std('door', { color: '#3B2A1E' }));
  door.position.set(0, 0.3, SIZE / 2 + 0.01);
  g.add(body, roof, door);
  g.userData.kind = 'building';
  return g;
}
