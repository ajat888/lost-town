// Menu bangun (DOM): daftar bangunan, biaya, dan status terkunci. Memilih tipe untuk ditaruh di grid.
import { effectiveCost, isUnlocked } from '../game/build-state.js';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function createBuildMenu({ app, defs, progress, economy, onSelect }) {
  const root = el('div', 'build-menu');
  const panel = el('div', 'panel build-menu__panel');
  const title = el('div', 'build-menu__title', 'Bangun');
  const list = el('div', 'build-menu__list');
  panel.append(title, list);
  root.appendChild(panel);
  app.appendChild(root);

  const items = new Map(); // id -> { btn, def }
  let selectedId = null;

  for (const def of defs) {
    const btn = el('button', 'build-item');
    btn.type = 'button';
    btn.append(
      el('span', 'build-item__name', def.name),
      el('span', 'build-item__fungsi', def.fungsi),
      el('span', 'build-item__cost')
    );
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      selectedId = selectedId === def.id ? null : def.id;
      onSelect(selectedId ? def : null);
      refresh();
    });
    items.set(def.id, { btn, def });
    list.appendChild(btn);
  }

  // Perbarui status tiap item: terkunci, mampu bayar, dan terpilih.
  function refresh() {
    for (const { btn, def } of items.values()) {
      const unlocked = isUnlocked(def, progress.buildings);
      btn.disabled = !unlocked;
      btn.dataset.selected = String(selectedId === def.id);
      const cost = effectiveCost(def, progress.buildings);
      btn.dataset.afford = String(economy.canAfford(cost));
      const costEl = btn.querySelector('.build-item__cost');
      if (!unlocked) {
        const req = defs.find((d) => d.id === def.requires);
        costEl.textContent = `Terkunci: bangun ${req ? req.name : ''} dulu`;
      } else {
        costEl.textContent = `${cost} koin`;
      }
    }
  }

  function clearSelection() {
    selectedId = null;
    refresh();
  }

  refresh();
  return { refresh, clearSelection };
}
