// Logika kuis percepatan (modul murni, tanpa DOM): pilih soal, nilai jawaban, hitung pemangkasan waktu.

export const QUESTIONS = 3;
export const GUESS_MS = 1500; // isian yang dijawab lebih cepat dari ini dianggap tebakan

export function normalize(text) {
  return String(text).trim().toLowerCase().replace(/\s+/g, ' ');
}

export function checkAnswer(input, expected) {
  return normalize(input) === normalize(expected);
}

export function isGuess(ms) {
  return ms < GUESS_MS;
}

// Pengali dari bangunan selesai yang punya efek (mis. Sekolah mempercepat kuis). Default 1.
export function quizBoost(list, defs) {
  let boost = 1;
  for (const b of list) {
    if (!b.done) continue;
    const def = defs.find((d) => d.id === b.type);
    if (def && def.effect && def.effect.quizSpeedMultiplier) {
      boost *= def.effect.quizSpeedMultiplier;
    }
  }
  return boost;
}

export function secondsPerCorrect(def, boost = 1) {
  return def.quizSecondsPerCorrect * boost;
}

// Fisher-Yates dengan rng yang bisa diganti (untuk tes).
export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Kata bermasalah (problemSet) didahulukan, sisanya acak. Tidak mengulang kata dalam satu kuis.
export function pickQuizWords(vocab, problemSet = new Set(), rng = Math.random, count = QUESTIONS) {
  const problem = shuffle(vocab.filter((w) => problemSet.has(w.en)), rng);
  const rest = shuffle(vocab.filter((w) => !problemSet.has(w.en)), rng);
  return [...problem, ...rest].slice(0, Math.min(count, vocab.length));
}
