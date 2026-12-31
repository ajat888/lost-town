// Progress tersimpan di localStorage — sederhana, satu kunci
const KEY = 'lost-town-progress';

const DEFAULTS = {
  visited: [],    // id lokasi yang sudah dikunjungi
  flags: {},     // kunci cerita bebas, mis. flags.sumurSeen = true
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
