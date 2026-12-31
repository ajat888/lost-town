// Cache MeshStandardMaterial per kunci: material dipakai ulang agar draw call & alokasi kecil (HP mid-low).
import * as THREE from 'three';

const cache = new Map();

export function std(key, opts = {}) {
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.02, ...opts });
    cache.set(key, m);
  }
  return m;
}
