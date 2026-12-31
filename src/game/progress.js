// Progress tersimpan di localStorage — satu kunci, default sesuai PRD §5.5
const KEY = 'lost-town-progress';

const DEFAULTS = {
  xp: 0,
  level: 1,
  streak: 0,
  lastPlay: null,
  unlocked: ['market'],
  reviewQueue: [],
  visited: [], // id lokasi yang sudah dikunjungi
  flags: {},   // kunci cerita bebas, mis. flags.sumurSeen = true
};

export function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...raw };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveProgress(progress) {
  localStorage.setItem(KEY, JSON.stringify(progress));
}

export function markVisited(progress, locId) {
  if (!progress.visited.includes(locId)) progress.visited.push(locId);
  saveProgress(progress);
}

export function setFlag(progress, key, value = true) {
  progress.flags[key] = value;
  saveProgress(progress);
}
