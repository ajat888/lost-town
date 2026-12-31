// Ikon SVG garis tebal (bukan emoji)
const ICON_FLAME = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-1.5.5-2.5 1.5-3.5C9 9.5 10 10 10.5 11 11 7.5 10 5 12 3Z"/><path d="M12 21c-2.5 0-4-1.6-4-3.5 0-1.6 1-2.5 2-3.5.6 1.3 1.3 1.7 2 2 .7-.3 1.4-.7 2-2 1 1 2 1.9 2 3.5 0 1.9-1.5 3.5-4 3.5Z"/></svg>`;
const ICON_STAR = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/></svg>`;

// XP per level untuk bar tipis (konstan, tak perlu di progress)
const XP_PER_LEVEL = 100;

function createHud({ app, progress }) {
  const hud = document.createElement('div');
  hud.className = 'hud';

  // Kiri atas: judul + XP bar tipis
  const left = document.createElement('div');
  left.className = 'hud-chip hud-left';

  const title = document.createElement('div');
  title.className = 'hud-title';
  title.textContent = 'LOST TOWN';
  left.appendChild(title);

  const bar = document.createElement('div');
  bar.className = 'hud-bar';
  const fill = document.createElement('div');
  fill.className = 'hud-bar__fill';
  bar.appendChild(fill);
  left.appendChild(bar);

  // Kanan atas: level + streak
  const right = document.createElement('div');
  right.className = 'hud-chip hud-right';
  const lvl = document.createElement('span');
  lvl.className = 'hud-stat';
  const str = document.createElement('span');
  str.className = 'hud-stat';
  right.append(lvl, str);

  hud.append(left, right);
  app.appendChild(hud);

  // Prompt interaksi: pill di tengah bawah
  const prompt = document.createElement('div');
  prompt.className = 'hud-prompt';
  prompt.hidden = true;
  app.appendChild(prompt);

  function render() {
    const level = progress.level ?? 1;
    const xp = progress.xp ?? 0;
    const streak = progress.streak ?? 0;
    const pct = Math.min(100, Math.max(0, ((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100));
    fill.style.width = pct + '%';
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

  return { setPrompt, hidePrompt, updateProgress };
}

export { createHud };
