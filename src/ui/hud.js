// HUD ala game mobile: panel gelap bersudut terpotong, angka Rajdhani, ikon SVG garis tebal (bukan emoji).
import { XP_PER_LEVEL } from '../game/progress.js';

const ICON_FLAME = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 3c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-1.5.5-2.5 1.5-3.5C9 9.5 10 10 10.5 11 11 7.5 10 5 12 3Z"/><path d="M12 21c-2.5 0-4-1.6-4-3.5 0-1.6 1-2.5 2-3.5.6 1.3 1.3 1.7 2 2 .7-.3 1.4-.7 2-2 1 1 2 1.9 2 3.5 0 1.9-1.5 3.5-4 3.5Z"/></svg>`;
const ICON_STAR = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/></svg>`;

function el(tag, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

export function createHud({ app, progress }) {
  const hud = el('div', 'hud');

  // Kiri: badge + judul + bar XP
  const left = el('div', 'hud-chip hud-left');
  const badge = el('div', 'hud-badge');
  badge.textContent = 'LT';
  const info = el('div', 'hud-info');
  const title = el('div', 'hud-title');
  title.textContent = 'PENJELAJAH';
  const bar = el('div', 'hud-bar');
  const fill = el('div', 'hud-bar__fill');
  bar.appendChild(fill);
  info.append(title, bar);
  left.append(badge, info);

  // Kanan: level + streak
  const right = el('div', 'hud-chip hud-right');
  const lvl = el('span', 'hud-stat');
  const str = el('span', 'hud-stat');
  right.append(lvl, str);

  hud.append(left, right);

  // Tengah: nama zona aktif (di bawah HUD)
  const zone = el('div', 'hud-zone');
  zone.hidden = true;

  // Prompt interaksi
  const prompt = el('div', 'hud-prompt');
  prompt.hidden = true;

  app.append(hud, zone, prompt);

  function render() {
    const level = progress.level ?? 1;
    const xp = progress.xp ?? 0;
    const streak = progress.streak ?? 0;
    const pct = Math.min(100, Math.max(0, ((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100));
    fill.style.width = pct + '%';
    badge.textContent = String(level);
    lvl.innerHTML = `${ICON_STAR}<span>LVL ${level}</span>`;
    str.innerHTML = `${ICON_FLAME}<span>${streak}</span>`;
    lvl.setAttribute('aria-label', `Level ${level}`);
    str.setAttribute('aria-label', `Streak ${streak} hari`);
  }
  render();

  function setPrompt(text) {
    if (!text) {
      prompt.hidden = true;
      prompt.textContent = '';
      return;
    }
    prompt.hidden = false;
    prompt.textContent = text;
  }

  function hidePrompt() {
    setPrompt(null);
  }

  function updateProgress() {
    render();
  }

  let lastZone = null;
  function setZone(name) {
    const text = name || '';
    if (text === lastZone) return;
    lastZone = text;
    zone.textContent = text;
    zone.hidden = !text;
  }

  return { setPrompt, hidePrompt, updateProgress, setZone };
}
