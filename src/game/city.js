// Kota: menghubungkan grid, bangunan, ekonomi, kuis, dan HUD. Dipanggil dari main.js.
// Vertical slice (PRD §8): tap tile -> taruh bangunan -> timer -> kuis -> koin.
import cityData from '../data/buildings.json';
import { createGrid } from './grid.js';
import { createBuildings } from './buildings.js';
import { createEconomy } from './economy.js';
import { canStartQuiz, effectiveCost, findDef, isUnlocked, remainingMs } from './build-state.js';
import { runQuiz, hasVocab } from './quiz.js';
import { saveProgress } from './progress.js';
import { createBuildMenu } from '../ui/build-menu.js';
import { createCityHud } from '../ui/city-hud.js';
import { createLearningReport } from '../ui/learning-report.js';

const DEFS = cityData.buildings;
const UI_EVERY_MS = 250;
const SAVE_EVERY_MS = 5000;

function fmt(ms) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Baris info sesuai efek bangunan. Bangunan tanpa produksi tidak menulis "Produksi: 0".
function effectLines(def) {
  const lines = [def.fungsi];
  const p = def.production || {};
  if (p.coinsPerMinute > 0) lines.push(`Produksi: ${p.coinsPerMinute} koin/menit`);
  if (p.population > 0) lines.push(`Populasi: +${p.population}`);
  if (def.effect && def.effect.quizSpeedMultiplier) {
    lines.push(`Kuis lebih cepat ×${def.effect.quizSpeedMultiplier.toString().replace('.', ',')}`);
  }
  return lines;
}

export function createCity({ scene, camera, renderer, app, progress }) {
  // Kamera top-down miring untuk mode kota (PRD §5.2)
  camera.position.set(0, 16, 13);
  camera.lookAt(0, 0, 0);

  const grid = createGrid(scene, { size: 12, tile: 2 });
  const buildings = createBuildings(scene, grid, DEFS, progress.buildings);
  const economy = createEconomy(progress, DEFS);
  const hud = createCityHud({ app });
  createLearningReport({ app, progress });
  let selected = null; // definisi bangunan yang dipilih di menu
  let openEntry = null; // bangunan yang infonya sedang terbuka
  let lastUi = 0;
  let lastSave = Date.now();
  // Render hanya saat scene berubah (PRD §6.2: hemat GPU & baterai). Mulai dengan true agar frame pertama digambar.
  let dirty = true;
  let highlightTimer = null;

  const menu = createBuildMenu({
    app,
    defs: DEFS,
    progress,
    economy,
    onSelect: (def) => {
      selected = def;
      if (!def) grid.showHighlight(null);
      dirty = true;
    },
  });

  economy.tick(Date.now()); // set lastTickAt agar hitungan koin mulai dari sekarang
  hud.update(progress);
  menu.refresh();

  function entryAt(t) {
    return progress.buildings.find((b) => b.c === t.c && b.r === t.r) || null;
  }

  function refreshInfo(now) {
    if (!openEntry) return;
    const def = findDef(DEFS, openEntry.type);
    if (!def) return;
    if (openEntry.done) {
      hud.showInfo(def.name, [...effectLines(def), 'Sudah selesai dibangun.'], null);
      return;
    }
    const canQuiz = hasVocab(def.topic) && canStartQuiz(openEntry, now);
    const quizNote = !hasVocab(def.topic)
      ? 'Kosakata topik ini belum tersedia.'
      : openEntry.quizUsed
        ? 'Kuis sudah dipakai untuk bangunan ini.'
        : 'Kuis menjawab benar akan memangkas timer.';
    hud.showInfo(
      def.name,
      [`Dibangun: sisa ${fmt(remainingMs(openEntry, now))}`, quizNote],
      { label: 'Kuis percepatan', disabled: !canQuiz, onClick: () => startQuiz(openEntry) }
    );
  }

  function startQuiz(entry) {
    hud.hideInfo();
    runQuiz(
      {
        app,
        progress,
        defs: DEFS,
        onChange: () => hud.update(progress),
      },
      entry
    ).then((res) => {
      if (res.skipped) hud.showToast('Kuis belum tersedia untuk bangunan ini');
      else hud.showToast(`Benar ${res.correct} dari ${res.total}`);
      saveProgress(progress);
      hud.update(progress);
      openEntry = entry;
      refreshInfo(Date.now());
    });
  }

  function onTap(clientX, clientY) {
    dirty = true;
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = {
      x: ((clientX - rect.left) / rect.width) * 2 - 1,
      y: -((clientY - rect.top) / rect.height) * 2 + 1,
    };
    const t = grid.pick(ndc, camera);
    if (!t) {
      openEntry = null;
      hud.hideInfo();
      grid.showHighlight(null);
      return;
    }

    const existing = entryAt(t);
    if (existing) {
      openEntry = existing;
      grid.showHighlight(null);
      refreshInfo(Date.now());
      return;
    }

    openEntry = null;
    hud.hideInfo();
    if (!selected) {
      grid.showHighlight(null);
      return;
    }

    const def = selected;
    const cost = effectiveCost(def, progress.buildings);
    let reason = null;
    if (!isUnlocked(def, progress.buildings)) reason = 'Bangunan ini belum terbuka';
    else if (!economy.canAfford(cost)) reason = `Koin kurang: butuh ${cost}`;
    else if (!grid.logic.isFree(t.c, t.r)) reason = 'Tile ini sudah terisi';
    grid.showHighlight(t, !reason);
    dirty = true;
    if (reason) {
      hud.showToast(reason);
      // Highlight merah hilang sendiri setelah sebentar, tidak menempel di layar.
      clearTimeout(highlightTimer);
      highlightTimer = setTimeout(() => {
        grid.showHighlight(null);
        dirty = true;
      }, 1200);
      return;
    }

    economy.spend(cost);
    buildings.place(def.id, t, Date.now());
    saveProgress(progress);
    hud.showToast(`${def.name} mulai dibangun`);
    selected = null;
    menu.clearSelection();
    grid.showHighlight(null);
    hud.update(progress);
  }

  const canvas = renderer.domElement;
  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved <= 10) onTap(e.clientX, e.clientY); // geser bukan tap
  });

  // Dipanggil tiap frame dari loop utama.
  function update(now = Date.now()) {
    const finished = buildings.tick(now);
    economy.tick(now);

    if (finished.length) {
      dirty = true; // mesh kerangka berganti bangunan utuh
      const names = finished.map((b) => findDef(DEFS, b.type).name).join(', ');
      hud.showToast(`${names} selesai`);
      menu.refresh();
      saveProgress(progress);
      lastSave = now;
      refreshInfo(now);
    }

    if (now - lastUi >= UI_EVERY_MS) {
      lastUi = now;
      hud.update(progress);
      menu.refresh();
      if (openEntry && hud.isInfoOpen()) refreshInfo(now);
    }

    if (now - lastSave >= SAVE_EVERY_MS) {
      lastSave = now;
      saveProgress(progress);
    }
  }

  // Dipanggil main.js: apakah scene perlu digambar ulang. Setelah dibaca, penanda di-reset.
  function consumeDirty() {
    const d = dirty;
    dirty = false;
    return d;
  }

  function markDirty() {
    dirty = true;
  }

  return { update, consumeDirty, markDirty, grid, economy };
}
