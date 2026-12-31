// Mini-game Pasar: pasangkan kartu Inggris ↔ Indonesia.
// 6–8 kata acak dari market.json; benar/salah dihitung, XP + reviewQueue disimpan.
import market from '../../data/vocab/market.json';
import { addToQueue } from '../spaced-rep.js';
import { addXp, markVisited, saveProgress, touchStreak } from '../progress.js';

export function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function run(ctx, loc) {
  const { hud, progress } = ctx;
  const rootApp = document.getElementById('app') || document.body;
  const words = shuffled(market.words).slice(0, 6 + Math.floor(Math.random() * 3));
  const total = words.length;

  const root = document.createElement('div');
  root.className = 'match';
  const panel = document.createElement('div');
  panel.className = 'panel match__panel';
  root.appendChild(panel);
  rootApp.appendChild(root);

  return new Promise((resolve) => {
    let closed = false;
    let selEn = null;
    let selId = null;
    let matched = 0;
    let wrong = 0;
    const wrongWords = new Set();
    const timers = new Set();

    const head = document.createElement('div');
    head.className = 'match__head';
    const title = document.createElement('div');
    title.className = 'match__title';
    title.textContent = 'Pasangkan kata';
    const meta = document.createElement('div');
    meta.className = 'match__meta';
    head.append(title, meta);

    const fb = document.createElement('div');
    fb.className = 'match__fb';
    fb.textContent = 'Tap kartu Inggris, lalu kartu artinya.';

    const cols = document.createElement('div');
    cols.className = 'match__cols';
    const colEn = document.createElement('div');
    colEn.className = 'match__col';
    const colId = document.createElement('div');
    colId.className = 'match__col';
    cols.append(colEn, colId);
    panel.append(head, fb, cols);

    function makeCard(label, side, word) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'card';
      b.dataset.side = side;
      b.dataset.key = word.en;
      b.textContent = label;
      b.addEventListener('click', () => tap(b, side));
      return b;
    }

    for (const w of shuffled(words)) colEn.appendChild(makeCard(w.en, 'en', w));
    for (const w of shuffled(words)) colId.appendChild(makeCard(w.id, 'id', w));
    updateMeta();

    function updateMeta() {
      meta.textContent = `${matched}/${total} benar · ${wrong} salah`;
    }

    function tap(card, side) {
      if (closed || card.disabled || card.dataset.state) return;
      if (side === 'en') {
        if (selEn) delete selEn.dataset.selected;
        selEn = card;
        card.dataset.selected = 'true';
      } else {
        if (selId) delete selId.dataset.selected;
        selId = card;
        card.dataset.selected = 'true';
      }
      if (!selEn || !selId) return;

      const a = selEn;
      const b = selId;
      selEn = null;
      selId = null;
      delete a.dataset.selected;
      delete b.dataset.selected;

      if (a.dataset.key === b.dataset.key) {
        a.dataset.state = 'correct';
        b.dataset.state = 'correct';
        a.disabled = true;
        b.disabled = true;
        matched++;
        fb.textContent = `Benar! ${a.textContent} = ${b.textContent}.`;
        updateMeta();
        if (matched === total) finish();
        return;
      }

      wrong++;
      wrongWords.add(a.dataset.key);
      wrongWords.add(b.dataset.key);
      a.dataset.state = 'wrong';
      b.dataset.state = 'wrong';
      a.disabled = true;
      b.disabled = true;
      const w = words.find((x) => x.en === a.dataset.key);
      fb.textContent = `Belum tepat — "${w.en}" artinya "${w.id}".`;
      updateMeta();
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (closed) return;
        delete a.dataset.state;
        delete b.dataset.state;
        a.disabled = false;
        b.disabled = false;
      }, 900);
      timers.add(timer);
    }

    function finish() {
      const gained = Math.max(0, matched * 10 - wrong * 3);
      for (const w of words) addToQueue(progress, w.en, !wrongWords.has(w.en));
      addXp(progress, gained);
      touchStreak(progress);
      markVisited(progress, (loc && loc.id) || 'pasar');
      saveProgress(progress);
      hud.updateProgress();
      hud.hidePrompt();

      panel.replaceChildren();
      const endTitle = document.createElement('div');
      endTitle.className = 'match__title';
      endTitle.textContent = 'Lapak kembali bersuara';
      const endBody = document.createElement('div');
      endBody.className = 'dialog__text';
      endBody.textContent = `Benar ${matched}, salah ${wrong}. +${gained} XP. ${total} kata masuk antrian review.`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.textContent = 'Kembali ke kota';
      btn.addEventListener('click', close);
      panel.append(endTitle, endBody, btn);
    }

    function close() {
      if (closed) return;
      closed = true;
      for (const t of timers) clearTimeout(t);
      timers.clear();
      root.remove();
      resolve();
    }
  });
}
