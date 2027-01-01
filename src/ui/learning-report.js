// Layar laporan belajar (DOM): metrik 7 hari dan daftar kata yang perlu latihan (PRD §5.8 G, §7).
// Hanya menampilkan angka dari summarize() di learning-log.js. Metrik yang belum dihitung ditulis jujur.
import market from '../data/vocab/market.json';
import daily from '../data/vocab/daily.json';
import verbs from '../data/vocab/verbs.json';
import { summarize } from '../game/learning-log.js';

const MIN_SAMPLE = 50; // PRD §7 langkah 7: cek metrik setelah ±50 jawaban uji
const ID_OF = new Map(
  [...market.words, ...daily.words, ...verbs.words].map((w) => [w.en, w.id])
);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

const pct = (x) => (x == null ? '-' : `${Math.round(x * 100)}%`);

export function createLearningReport({ app, progress }) {
  const openBtn = el('button', 'btn report-btn', 'Laporan');
  openBtn.type = 'button';

  const overlay = el('div', 'quiz report');
  overlay.style.display = 'none';
  const panel = el('div', 'panel quiz__panel');
  overlay.appendChild(panel);
  app.append(openBtn, overlay);

  function row(label, value, note) {
    const r = el('div', 'report__row');
    r.append(el('div', 'report__label', label), el('div', 'report__value', value));
    if (note) r.appendChild(el('div', 'report__note', note));
    return r;
  }

  function render() {
    const s = summarize(progress.log, Date.now());
    const gapPts = s.transferGap == null ? '-' : `${Math.round(s.transferGap * 100)} poin`;
    const words = s.problemWords.length
      ? s.problemWords.map((w) => `${w} (${ID_OF.get(w) || '?'})`).join(', ')
      : 'Belum ada';

    const close = el('button', 'btn', 'Tutup');
    close.type = 'button';
    close.addEventListener('click', () => {
      overlay.style.display = 'none';
    });

    panel.replaceChildren(
      el('div', 'quiz__title', 'Laporan belajar (7 hari)'),
      row('Jawaban', `${s.answers}`, s.answers < MIN_SAMPLE ? `Belum cukup untuk dibaca (target ±${MIN_SAMPLE}).` : null),
      row('Akurasi', pct(s.accuracy)),
      row('Active recall', pct(s.activeRecall), 'Target ≥ 50% dari jawaban.'),
      row('Selisih ingat vs transfer', gapPts, 'Target ≤ 15 poin.'),
      row('Kata perlu latihan', words, 'Salah ≥ 3 kali dalam 7 hari.'),
      el('div', 'report__note', 'Belum dihitung: retensi D1/D7 (A), kemajuan 2 minggu (B), akurasi per sesi (E).'),
      close,
    );
  }

  openBtn.addEventListener('click', () => {
    render();
    overlay.style.display = 'flex';
  });

  return { open: () => openBtn.click() };
}
