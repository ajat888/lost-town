// Kuis percepatan (DOM): 3 soal. 0 = ingat (isian), 1 = transfer (kalimat baru), 2 = susun kata.
// Kata dari topik bangunan, dicampur dengan topik lain yang sudah terbuka (interleaving).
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
  joinTokens,
  mixTopic,
  pickQuizWords,
  questionType,
  quizBoost,
  scrambleTokens,
  secondsPerCorrect,
  tokenize,
} from './quiz-logic.js';

// Topik bangunan -> kosakata. Semua topik di buildings.json sudah punya file.
const VOCAB = { market: market.words, daily: daily.words, verbs: verbs.words };

export function hasVocab(topic) {
  return Array.isArray(VOCAB[topic]) && VOCAB[topic].length > 0;
}

// Kata dari topik lain yang sudah terbuka (bangunan selesai), untuk campuran.
function otherTopicWords(progress, defs, topic) {
  const topics = new Set(
    progress.buildings
      .filter((b) => b.done)
      .map((b) => findDef(defs, b.type))
      .filter((d) => d && d.topic !== topic && hasVocab(d.topic))
      .map((d) => d.topic)
  );
  return [...topics].flatMap((t) => VOCAB[t]);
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

  const base = pickQuizWords(VOCAB[def.topic], new Set(problemWords(progress.log)), Math.random, QUESTIONS);
  const words = mixTopic(base, otherTopicWords(progress, defs, def.topic), Math.random);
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
    let qType = 'recall'; // jenis yang benar-benar dipakai untuk soal ini
    let pool = []; // token susun kata: { t, used }
    let chosen = []; // indeks token yang sudah dipilih, berurutan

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
    const susun = el('div', 'quiz__susun');
    const chipRow = el('div', 'quiz__chips');
    const ansEl = el('div', 'quiz__ans');
    const resetBtn = el('button', 'quiz__reset', 'Ulang');
    resetBtn.type = 'button';
    susun.append(chipRow, ansEl, resetBtn);
    const fb = el('div', 'quiz__fb');
    panel.append(head, meta, prompt, form, susun, fb);

    const answered = () => submit.textContent === 'Lanjut';

    // Jawaban saat ini: isian dari input, susun dari token yang dipilih.
    function currentAnswer(w) {
      if (qType === 'susun') return joinTokens(chosen.map((i) => pool[i].t), w.en);
      return input.value;
    }

    function setChipsDisabled(disabled) {
      chipRow.querySelectorAll('button').forEach((b) => {
        b.disabled = disabled;
      });
      resetBtn.disabled = disabled;
    }

    function renderSusun(w) {
      const tokens = tokenize(w.en);
      pool = scrambleTokens(tokens).map((t) => ({ t, used: false }));
      chosen = [];
      chipRow.replaceChildren();
      pool.forEach((p, i) => {
        const b = el('button', 'quiz__chip', p.t);
        b.type = 'button';
        b.addEventListener('click', () => {
          if (p.used || answered()) return;
          p.used = true;
          b.disabled = true;
          chosen.push(i);
          ansEl.textContent = currentAnswer(w);
        });
        chipRow.appendChild(b);
      });
      ansEl.textContent = '';
    }

    function showQuestion() {
      const w = words[index];
      const type = questionType(index);
      const blanked = type === 'transfer' ? blankSentence(w.example2, w.en) : null;
      qType = blanked ? 'transfer' : type === 'susun' ? 'susun' : 'recall';
      const label = qType === 'transfer' ? ' · isi kata yang kosong' : qType === 'susun' ? ' · susun hurufnya' : '';
      meta.textContent = `Soal ${index + 1} dari ${words.length}${label}`;

      if (qType === 'susun') {
        prompt.textContent = w.id;
        input.style.display = 'none';
        susun.style.display = '';
        renderSusun(w);
        setChipsDisabled(false);
      } else {
        prompt.textContent = blanked ?? w.id;
        input.style.display = '';
        susun.style.display = 'none';
        input.value = '';
        input.disabled = false;
        input.focus();
      }
      submit.disabled = false;
      fb.textContent = '';
      submit.textContent = 'Jawab';
      qStart = Date.now();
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

    resetBtn.addEventListener('click', () => {
      if (answered()) return;
      const w = words[index];
      pool.forEach((p) => {
        p.used = false;
      });
      chosen = [];
      chipRow.querySelectorAll('button').forEach((b) => {
        b.disabled = false;
      });
      ansEl.textContent = currentAnswer(w);
    });

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (submit.disabled) return;
      if (answered()) {
        next();
        return;
      }
      const w = words[index];
      const ms = Date.now() - qStart;
      const ok = checkAnswer(currentAnswer(w), w.en);
      // Tebakan hanya berlaku untuk isian (§5.8-E). Susun kata selalu dihitung.
      const guess = qType !== 'susun' && isGuess(ms);
      // Tebakan (terlalu cepat) tidak memangkas timer, agar tombol tidak dipakai asal.
      if (ok && !guess) {
        correctCount += 1;
        gained += secondsPerCorrect(def);
      }

      const logType = qType === 'transfer' ? 'transfer' : 'recall';
      const mode = qType === 'susun' ? 'susun' : 'fill';
      recordAnswer(progress, { word: w.en, topic: def.topic, mode, type: logType, correct: ok, ms });
      addToQueue(progress, w.en, ok && !guess);

      input.disabled = true;
      setChipsDisabled(true);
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
