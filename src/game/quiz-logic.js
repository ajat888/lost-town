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

// Kuis tidak boleh menghabiskan seluruh waktu bangun: maksimal setengahnya (usulan).
export const MAX_CUT_RATIO = 0.5;

export function capCut(cutMs, buildSeconds) {
  return Math.min(cutMs, buildSeconds * 1000 * MAX_CUT_RATIO);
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

// Jenis soal ke-i: 0 ingat (isian id -> en), 1 transfer (kalimat baru, kata dikosongkan), 2 susun kata.
export function questionType(index) {
  if (index === 1) return 'transfer';
  if (index === 2) return 'susun';
  return 'recall';
}

// Kosongkan kata target di kalimat. Mengembalikan null jika kata tidak muncul tepat sekali.
export function blankSentence(sentence, word) {
  if (!sentence || !word) return null;
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${esc}\\b`, 'gi');
  const found = sentence.match(re) || [];
  if (found.length !== 1) return null;
  return sentence.replace(re, '___');
}

// Kata bermasalah (problemSet) didahulukan, sisanya acak. Tidak mengulang kata dalam satu kuis.
export function pickQuizWords(vocab, problemSet = new Set(), rng = Math.random, count = QUESTIONS) {
  const problem = shuffle(vocab.filter((w) => problemSet.has(w.en)), rng);
  const rest = shuffle(vocab.filter((w) => !problemSet.has(w.en)), rng);
  return [...problem, ...rest].slice(0, Math.min(count, vocab.length));
}

// Susun kata: pecah kata jadi huruf (kata tunggal) atau kata (frasa), lalu acak urutannya.
export function tokenize(en) {
  return en.includes(' ') ? en.split(' ') : [...en];
}

export function joinTokens(tokens, en) {
  return en.includes(' ') ? tokens.join(' ') : tokens.join('');
}

// Acak token. Diusahakan agar urutannya berbeda dari yang benar.
export function scrambleTokens(tokens, rng = Math.random) {
  if (tokens.length < 2) return tokens.slice();
  const key = tokens.join('\u0001');
  for (let i = 0; i < 12; i++) {
    const s = shuffle(tokens, rng);
    if (s.join('\u0001') !== key) return s;
  }
  return tokens.slice();
}

// Campur topik (PRD §5.5 interleaving): soal terakhir diganti kata dari topik lain yang sudah terbuka.
export function mixTopic(words, others, rng = Math.random) {
  if (!others.length || !words.length) return words;
  const pick = shuffle(others, rng)[0];
  if (words.some((w) => w.en === pick.en)) return words;
  return [...words.slice(0, -1), pick];
}
