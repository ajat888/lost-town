// Grid kota (three.js): raycast tap ke bidang tanah, highlight tile, dan penempatan mesh.
// Logika occupancy ada di grid-logic.js.
import * as THREE from 'three';
import { createGridLogic, tileFromWorld, tileCenter } from './grid-logic.js';

export function createGrid(scene, { size = 12, tile = 2 } = {}) {
  const logic = createGridLogic(size);
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const raycaster = new THREE.Raycaster();
  const hit = new THREE.Vector3();
  const meshes = new Map(); // "c,r" -> mesh

  const highlight = new THREE.Mesh(
    new THREE.PlaneGeometry(tile * 0.96, tile * 0.96),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.35, depthWrite: false })
  );
  highlight.rotation.x = -Math.PI / 2;
  highlight.visible = false;
  scene.add(highlight);

  const key = (t) => `${t.c},${t.r}`;

  // Tap layar (ndc) -> tile, atau null jika di luar grid.
  function pick(ndc, camera) {
    raycaster.setFromCamera(ndc, camera);
    if (!raycaster.ray.intersectPlane(ground, hit)) return null;
    return tileFromWorld(hit.x, hit.z, size, tile);
  }

  // Highlight hijau (biru) jika bisa ditaruh, merah jika tidak.
  function showHighlight(t, ok = true) {
    if (!t) {
      highlight.visible = false;
      return;
    }
    const p = tileCenter(t.c, t.r, size, tile);
    highlight.position.set(p.x, 0.02, p.z);
    highlight.material.color.set(ok ? '#38BDF8' : '#E5484D');
    highlight.visible = true;
  }

  // Taruh mesh di tile. Mengembalikan false jika tile tidak kosong.
  function place(t, mesh) {
    if (!logic.occupy(t.c, t.r, mesh.userData.id || 'bangunan')) return false;
    const p = tileCenter(t.c, t.r, size, tile);
    mesh.position.set(p.x, 0, p.z);
    scene.add(mesh);
    meshes.set(key(t), mesh);
    return true;
  }

  // Kosongkan tile dan buang mesh-nya.
  function free(t) {
    const mesh = meshes.get(key(t));
    if (mesh) {
      scene.remove(mesh);
      meshes.delete(key(t));
    }
    return logic.free(t.c, t.r);
  }

  return { logic, pick, place, free, showHighlight, size, tile };
}
