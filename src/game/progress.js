// Progress tersimpan di localStorage — satu kunci, default sesuai PRD §5.5
const KEY = 'lost-town-progress';
export const XP_PER_LEVEL = 100;
const DAY = 86400000;

const DEFAULTS = {
  xp: 0,
  level: 1,
  streak: 0,
  lastPlay: null,
  unlocked: ['market'],
  reviewQueue: [],
  visited: [], // id lokasi yang sudah dikunjungi
  flags: {},   // kunci cerita bebas, mis. flags.sumurSeen = true
  // Kota (PRD §5.7)
  coins: 0,
  starterGranted: false, // modal awal sudah diberikan (sekali saja, termasuk pemain lama tanpa bangunan)
  population: 0,
  buildings: [],   // entri bangunan, lihat build-state.js
  lastTickAt: null, // waktu terakhir ekonomi dihitung (untuk hasil saat game ditutup)
  log: [],          // log jawaban, lihat learning-log.js
  wordStats: {},    // ringkasan per kata
};

// Usulan: koin awal agar Rumah (50) bisa dibangun tanpa menunggu pemasukan, yang belum ada.
export const STARTER_COINS = 100;

// structuredClone: tiap pemanggilan dapat array/objek baru, tidak berbagi dengan DEFAULTS.
export function loadProgress() {
  let p;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    p = structuredClone({ ...DEFAULTS, ...raw });
  } catch {
    p = structuredClone(DEFAULTS);
  }
  // Pemain baru, atau pemain lama yang belum punya bangunan dan kehabisan koin: beri modal awal sekali.
  if (!p.starterGranted && (!p.buildings || p.buildings.length === 0)) {
    p.coins = Math.max(p.coins || 0, STARTER_COINS);
    p.starterGranted = true;
  }
  return p;
}

export function saveProgress(progress) {
  localStorage.setItem(KEY, JSON.stringify(progress));
}

// Tambah XP dan hitung ulang level. Mengembalikan level baru.
export function addXp(progress, points) {
  progress.xp = Math.max(0, (progress.xp || 0) + points);
  progress.level = Math.floor(progress.xp / XP_PER_LEVEL) + 1;
  return progress.level;
}

// Streak harian: main di hari yang sama tidak menambah, kemarin +1, bolong reset ke 1.
export function touchStreak(progress, now = Date.now()) {
  const today = Math.floor(now / DAY);
  const last = progress.lastPlay ? Math.floor(progress.lastPlay / DAY) : null;
  if (last === today) return progress.streak;
  progress.streak = last === today - 1 ? (progress.streak || 0) + 1 : 1;
  progress.lastPlay = now;
  return progress.streak;
}

export function markVisited(progress, locId) {
  if (!progress.visited.includes(locId)) progress.visited.push(locId);
  saveProgress(progress);
}

export function setFlag(progress, key, value = true) {
  progress.flags[key] = value;
  saveProgress(progress);
}
