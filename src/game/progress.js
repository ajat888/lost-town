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
  population: 0,
  buildings: [],   // entri bangunan, lihat build-state.js
  lastTickAt: null, // waktu terakhir ekonomi dihitung (untuk hasil saat game ditutup)
  log: [],          // log jawaban, lihat learning-log.js
  wordStats: {},    // ringkasan per kata
};

// structuredClone: tiap pemanggilan dapat array/objek baru, tidak berbagi dengan DEFAULTS.
export function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return structuredClone({ ...DEFAULTS, ...raw });
  } catch {
    return structuredClone(DEFAULTS);
  }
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
