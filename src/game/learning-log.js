// Log belajar & metrik §5.8 (modul murni, tanpa UI). Dibatasi 500 entri terakhir.
// Setiap jawaban: { word, topic, mode, type, correct, ms }. Field guess dihitung di sini.
import { isGuess } from './quiz-logic.js';

export const LOG_LIMIT = 500;
const DAY = 86400000;
const WEEK = 7 * DAY;
export const MASTER_STREAK = 3; // benar 3 kali berturut-turut di hari berbeda

export function recordAnswer(progress, answer, now = Date.now()) {
  if (!Array.isArray(progress.log)) progress.log = [];
  if (!progress.wordStats) progress.wordStats = {};

  const guess = answer.mode === 'fill' && isGuess(answer.ms);
  progress.log.push({
    t: now,
    word: answer.word,
    topic: answer.topic,
    mode: answer.mode,
    type: answer.type,
    correct: !!answer.correct,
    ms: answer.ms,
    guess,
  });
  if (progress.log.length > LOG_LIMIT) progress.log.splice(0, progress.log.length - LOG_LIMIT);

  // Tebakan tidak masuk metrik A dan B (§5.8 E), jadi wordStats juga dilewati.
  if (!guess) updateWordStats(progress.wordStats, answer, now);
  return progress.log[progress.log.length - 1];
}

function updateWordStats(stats, answer, now) {
  const s = stats[answer.word] || {
    seen: 0,
    correct: 0,
    streakCorrect: 0,
    lastSeen: null,
    mastered: false,
    lastCorrectDay: null, // internal: hari terakhir jawaban benar dihitung ke streak
  };
  s.seen += 1;
  s.lastSeen = now;
  const day = Math.floor(now / DAY);
  if (answer.correct) {
    s.correct += 1;
    if (s.lastCorrectDay !== day) {
      s.streakCorrect += 1;
      s.lastCorrectDay = day;
    }
  } else {
    s.streakCorrect = 0;
    s.lastCorrectDay = null;
  }
  s.mastered = s.streakCorrect >= MASTER_STREAK;
  stats[answer.word] = s;
}

// Metrik D: porsi jawaban active recall (isian/susun) dari semua jawaban non-tebakan dalam 7 hari. Target ≥ 0.5.
export function activeRecallShare(log, now = Date.now()) {
  const recent = log.filter((e) => now - e.t <= WEEK && !e.guess);
  if (recent.length === 0) return null;
  const recall = recent.filter((e) => e.mode === 'fill' || e.mode === 'susun').length;
  return recall / recent.length;
}

// Metrik G: kata dengan ≥ 3 jawaban salah dalam 7 hari ("perlu latihan").
export function problemWords(log, now = Date.now(), threshold = 3) {
  const wrongCount = new Map();
  for (const e of log) {
    if (now - e.t > WEEK || e.correct) continue;
    wrongCount.set(e.word, (wrongCount.get(e.word) || 0) + 1);
  }
  return [...wrongCount].filter(([, n]) => n >= threshold).map(([w]) => w);
}

// Metrik C (PRD §5.8): selisih akurasi ingat vs transfer, dihitung per kata yang punya keduanya.
// Nilai 0,15 berarti 15 poin persentase. Target ≤ 0,15. Null jika belum ada kata yang punya keduanya.
export function transferGap(log, now = Date.now()) {
  const byWord = new Map();
  for (const e of log) {
    if (now - e.t > WEEK || e.guess) continue;
    if (e.type !== 'recall' && e.type !== 'transfer') continue;
    const slot = byWord.get(e.word) || { recall: [], transfer: [] };
    slot[e.type].push(e.correct);
    byWord.set(e.word, slot);
  }
  const gaps = [];
  for (const { recall, transfer } of byWord.values()) {
    if (!recall.length || !transfer.length) continue;
    const r = recall.filter(Boolean).length / recall.length;
    const t = transfer.filter(Boolean).length / transfer.length;
    gaps.push(r - t);
  }
  if (!gaps.length) return null;
  return gaps.reduce((a, b) => a + b, 0) / gaps.length;
}

// Ringkasan 7 hari untuk layar laporan (learning-report.js). Semua angka dari modul murni ini.
export function summarize(log, now = Date.now()) {
  const recent = log.filter((e) => now - e.t <= WEEK && !e.guess);
  const accuracy = recent.length ? recent.filter((e) => e.correct).length / recent.length : null;
  return {
    answers: recent.length,
    accuracy,
    activeRecall: activeRecallShare(log, now),
    transferGap: transferGap(log, now),
    problemWords: problemWords(log, now),
  };
}
