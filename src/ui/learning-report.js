// Layar laporan belajar (DOM): metrik 7 hari dan daftar kata yang perlu latihan (PRD §5.8 G, §7).
// Hanya menampilkan angka dari summarize() di learning-log.js. Metrik yang belum dihitung ditulis jujur.
import market from '../data/vocab/market.json';
import daily from '../data/vocab/daily.json';
import verbs from '../data/vocab/verbs.json';
import { summarize } from '../game/learning-log.js';
import { retentionA, progressB, sessionsE, activityF } from '../game/metrics.js';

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

    const now = Date.now();
    const a = retentionA(progress.log);
    const b = progressB(progress.log, now);
    const e = sessionsE(progress.log);
    const f = activityF(progress.log);
    const sesi = e.last == null ? '-' : pct(e.last);
    const tren = e.trendOk == null ? 'belum cukup sesi' : e.trendOk ? 'tidak turun' : 'turun';
    const aTxt = (x, n) => (x == null ? `- (n=${n})` : `${pct(x)} (n=${n})`);

    panel.replaceChildren(
      el('div', 'quiz__title', 'Laporan belajar'),
      row('Jawaban 7 hari', `${s.answers}`, s.answers < MIN_SAMPLE ? `Belum cukup untuk dibaca (target ±${MIN_SAMPLE}).` : null),
      row('Akurasi 7 hari', pct(s.accuracy)),
      row('Active recall', pct(s.activeRecall), 'Target ≥ 50% dari jawaban.'),
      row('Selisih ingat vs transfer', gapPts, 'Target ≤ 15 poin.'),
      row('A. Retensi hari 1', aTxt(a.d1, a.n1), 'Target ≥ 70%.'),
      row('A. Retensi hari 3', aTxt(a.d3, a.n3)),
      row('A. Retensi hari 7', aTxt(a.d7, a.n7), 'Target ≥ 60%.'),
      row('B. Kata dikuasai ≤ 14 hari', b.share == null ? `- (${b.eligible} kata dinilai)` : pct(b.share), 'Target ≥ 60%.'),
      row('E. Akurasi sesi terakhir', sesi, `Tren 5 sesi: ${tren}. Target: tidak turun.`),
      row('F. Hari aktif', f ? `${f.activeDays} hari` : '-', f ? `Kembali hari ke-1: ${f.d1 ? 'ya' : 'tidak'}` : null),
      row('Kata perlu latihan', words, 'Salah ≥ 3 kali dalam 7 hari.'),
      el('div', 'report__note', 'Angka ini baru bermakna dengan ±50 jawaban dari beberapa pengguna.'),
      close,
    );
  }

  openBtn.addEventListener('click', () => {
    render();
    overlay.style.display = 'flex';
  });

  return { open: () => openBtn.click() };
}
