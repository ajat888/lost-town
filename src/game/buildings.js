// Bangunan kota (three.js): taruh bangunan di grid, spawn mesh, dan ganti mesh saat selesai.
// Logika timer ada di build-state.js; data tiap progress.buildings dipakai langsung.
import { findDef, placeBuilding, tickBuildings } from './build-state.js';
import { makeScaffold, makeBuilding } from './building-mesh.js';

export function createBuildings(scene, grid, defs, list) {
  const groups = new Map(); // entry.id -> Group mesh

  function attach(entry, def) {
    const g = entry.done ? makeBuilding(def) : makeScaffold(def);
    g.userData.id = entry.id;
    if (grid.place({ c: entry.c, r: entry.r }, g)) groups.set(entry.id, g);
  }

  // Muat ulang bangunan tersimpan saat game dibuka.
  for (const entry of list) {
    const def = findDef(defs, entry.type);
    if (def) attach(entry, def);
  }

  // Taruh bangunan baru. Mengembalikan entri, atau null jika tile tidak kosong / tipe tidak dikenal.
  function place(typeId, tile, now = Date.now()) {
    const def = findDef(defs, typeId);
    if (!def || !grid.logic.isFree(tile.c, tile.r)) return null;
    const entry = placeBuilding(list, def, tile, now);
    attach(entry, def);
    return entry;
  }

  // Cek timer. Bangunan yang baru selesai diganti mesh-nya. Mengembalikan entri yang baru selesai.
  function tick(now = Date.now()) {
    const finished = tickBuildings(list, now);
    for (const entry of finished) {
      const g = groups.get(entry.id);
      const def = findDef(defs, entry.type);
      if (!g || !def) continue;
      const done = makeBuilding(def);
      g.clear();
      g.add(...done.children);
      g.userData.kind = 'building';
    }
    return finished;
  }

  return { place, tick, list: () => list };
}
