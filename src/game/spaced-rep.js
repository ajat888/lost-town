// Spaced repetition: antrian review berbasis tanggal (1/3/7 hari).
// Modul murni — pemanggil yang menyimpan progress (saveProgress).
export const INTERVALS = [1, 3, 7];
const DAY = 86400000;

// Masukkan kata ke reviewQueue.
// Benar → box naik (1 → 3 → 7 hari); salah/baru → box 0 (besok lagi).
export function addToQueue(progress, word, correct = true, now = Date.now()) {
  if (!Array.isArray(progress.reviewQueue)) progress.reviewQueue = [];
  const q = progress.reviewQueue;
  const i = q.findIndex((r) => r.word === word);
  let box = 0;
  if (i >= 0 && correct) box = Math.min((q[i].box ?? 0) + 1, INTERVALS.length - 1);
  const entry = { word, box, dueAt: now + INTERVALS[box] * DAY };
  if (i >= 0) q[i] = entry;
  else q.push(entry);
  return entry;
}

export function getDueWords(progress, now = Date.now()) {
  return (progress.reviewQueue || []).filter((r) => r.dueAt <= now).map((r) => r.word);
}
