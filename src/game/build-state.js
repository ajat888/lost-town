// Status bangunan (modul murni, tanpa three.js): timer konstruksi dan pemangkasan timer.
// Semua fungsi bekerja langsung di array progress.buildings (satu sumber kebenaran).
// Entri: { id, type, c, r, startedAt, doneAt, done, quizUsed }

export function findDef(defs, typeId) {
  return defs.find((d) => d.id === typeId) || null;
}

// Bangunan terbuka jika tidak punya syarat, atau syaratnya sudah selesai dibangun.
export function isUnlocked(def, list) {
  if (!def.requires) return true;
  return list.some((b) => b.type === def.requires && b.done);
}

export function placeBuilding(list, def, tile, now = Date.now()) {
  const id = `${def.id}-${now}-${Math.random().toString(36).slice(2, 7)}`;
  const entry = {
    id,
    type: def.id,
    c: tile.c,
    r: tile.r,
    startedAt: now,
    doneAt: now + def.buildSeconds * 1000,
    done: false,
    quizUsed: false,
  };
  list.push(entry);
  return entry;
}

// Tandai bangunan yang waktunya sudah habis. Mengembalikan daftar yang baru selesai.
export function tickBuildings(list, now = Date.now()) {
  const finished = [];
  for (const b of list) {
    if (!b.done && now >= b.doneAt) {
      b.done = true;
      finished.push(b);
    }
  }
  return finished;
}

export function remainingMs(entry, now = Date.now()) {
  return Math.max(0, entry.doneAt - now);
}

// Kuis hanya boleh sekali per siklus konstruksi dan hanya saat bangunan masih dibangun.
export function canStartQuiz(entry, now = Date.now()) {
  return !entry.done && !entry.quizUsed && remainingMs(entry, now) > 0;
}

// Pangkas sisa waktu. Jika sisa jadi 0, tickBuildings akan menandainya selesai.
export function speedUp(entry, ms, now = Date.now()) {
  if (entry.done) return 0;
  const cut = Math.min(Math.max(0, ms), remainingMs(entry, now));
  entry.doneAt -= cut;
  return cut;
}

// Biaya naik setiap kali bangunan jenis sama dibangun lagi. Mencegah koin menumpuk tak terbatas.
// Usulan: Rumah 50, 58, 66, 76, ... Belum diuji dengan pemain.
export const COST_GROWTH = 1.15;

export function effectiveCost(def, list) {
  const n = list.filter((b) => b.type === def.id).length;
  return Math.round(def.cost * Math.pow(COST_GROWTH, n));
}
