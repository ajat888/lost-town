// Kuis percepatan (DOM, isian / active recall): 3 soal dari kosakata topik bangunan.
// Jawaban benar (bukan tebakan) memangkas sisa timer. Kuis sekali per siklus konstruksi.
import market from '../data/vocab/market.json';
import daily from '../data/vocab/daily.json';
import verbs from '../data/vocab/verbs.json';
import { addToQueue } from './spaced-rep.js';
import { addXp, saveProgress } from './progress.js';
import { recordAnswer, problemWords } from './learning-log.js';
import { canStartQuiz, findDef, speedUp } from './build-state.js';
import {
  QUESTIONS,
  blankSentence,
  capCut,
  checkAnswer,
  isGuess,
  pickQuizWords,
  questionType,
  quizBoost,
  secondsPerCorrect,
} from './quiz-logic.js';

// Topik bangunan -> kosakata. Semua topik di buildings.json sudah punya file.
const VOCAB = { market: market.words, daily: daily.words, verbs: verbs.words };

export function hasVocab(topic) {
  return Array.isArray(VOCAB[topic]) && VOCAB[topic].length > 0;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ctx = { app, progress, defs, onChange }. entry = bangunan di progress.buildings.
// Resolve: { correct, total, skipped }.
export function runQuiz(ctx, entry) {
  const { app, progress, defs } = ctx;
  const def = findDef(defs, entry.type);
  if (!def || !hasVocab(def.topic) || !canStartQuiz(entry)) {
    return Promise.resolve({ correct: 0, total: 0, skipped: true });
  }

  const words = pickQuizWords(VOCAB[def.topic], new Set(problemWords(progress.log)), Math.random, QUESTIONS);
  entry.quizUsed = true;
  saveProgress(progress);

  return new Promise((resolve) => {
    const root = el('div', 'quiz');
    const panel = el('div', 'panel quiz__panel');
    root.appendChild(panel);
    app.appendChild(root);

    let index = 0;
    let correctCount = 0;
    let gained = 0; // detik yang dipangkas (hanya dari jawaban bukan tebakan)
    let qStart = Date.now();

    const head = el('div', 'quiz__title', `Kuis percepatan: ${def.name}`);
    const meta = el('div', 'quiz__meta');
    const prompt = el('div', 'dialog__word');
    const form = el('form', 'quiz__form');
    const input = el('input', 'quiz__input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.placeholder = 'tulis dalam bahasa Inggris';
    const submit = el('button', 'btn', 'Jawab');
    submit.type = 'submit';
    form.append(input, submit);
    const fb = el('div', 'quiz__fb');
    panel.append(head, meta, prompt, form, fb);

    // Jenis soal yang benar-benar dipakai. Transfer jatuh ke ingat jika kalimat kedua tidak valid.
    let qType = 'recall';

    function showQuestion() {
      const w = words[index];
      const blanked = questionType(index) === 'transfer' ? blankSentence(w.example2, w.en) : null;
      qType = blanked ? 'transfer' : 'recall';
      meta.textContent = `Soal ${index + 1} dari ${words.length}${qType === 'transfer' ? ' · isi kata yang kosong' : ''}`;
      prompt.textContent = blanked ?? w.id;
      input.value = '';
      input.disabled = false;
      submit.disabled = false;
      fb.textContent = '';
      submit.textContent = 'Jawab';
      qStart = Date.now();
      input.focus();
    }

    function finish() {
      const boost = quizBoost(progress.buildings, defs);
      const cutMs = capCut(gained * boost * 1000, def.buildSeconds);
      speedUp(entry, cutMs);
      addXp(progress, correctCount * 10);
      saveProgress(progress);
      ctx.onChange?.();

      panel.replaceChildren(
        el('div', 'quiz__title', 'Kuis selesai'),
        el('div', 'dialog__text', `Benar ${correctCount} dari ${words.length}. Waktu dipangkas ${Math.round(cutMs / 1000)} detik.`),
      );
      const close = el('button', 'btn', 'Tutup');
      close.type = 'button';
      close.addEventListener('click', () => {
        root.remove();
        resolve({ correct: correctCount, total: words.length, skipped: false });
      });
      panel.appendChild(close);
    }

    function next() {
      index += 1;
      if (index >= words.length) finish();
      else showQuestion();
    }

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (submit.disabled) return;
      const w = words[index];
      const ms = Date.now() - qStart;

      // Tahap 1: periksa jawaban. Tahap 2: tombol berubah menjadi "Lanjut".
      if (submit.textContent === 'Lanjut') {
        next();
        return;
      }

      const ok = checkAnswer(input.value, w.en);
      const guess = isGuess(ms);
      // Tebakan (terlalu cepat) tidak memangkas timer, agar tombol tidak dipakai asal.
      if (ok && !guess) {
        correctCount += 1;
        gained += secondsPerCorrect(findDef(defs, entry.type));
      }

      recordAnswer(progress, { word: w.en, topic: def.topic, mode: 'fill', type: qType, correct: ok, ms });
      addToQueue(progress, w.en, ok && !guess);

      input.disabled = true;
      submit.textContent = 'Lanjut';
      if (ok) {
        fb.textContent = guess ? 'Benar, tapi terlalu cepat. Tidak menghitung untuk timer.' : 'Benar!';
      } else {
        fb.textContent = `Belum tepat. Jawaban: "${w.en}" (${w.id}). Contoh: ${w.example}`;
      }
    });

    showQuestion();
  });
}
