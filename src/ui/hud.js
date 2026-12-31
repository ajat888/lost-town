import { LOCATIONS } from '../game/locations.js';

function createHud({ app, progress }) {
  const hud = document.createElement('div');
  hud.className = 'hud';

  const left = document.createElement('div');
  left.className = 'hud-stack';

  const title = document.createElement('div');
  title.className = 'hud-chip hud-title';
  title.textContent = 'LOST TOWN';
  left.appendChild(title);

  const xp = document.createElement('div');
  xp.className = 'hud-chip hud-xp';
  left.appendChild(xp);

  const right = document.createElement('div');
  right.className = 'hud-chip hud-progress';
  const bar = document.createElement('div');
  bar.className = 'hud-progress__bar';
  right.appendChild(bar);

  hud.appendChild(left);
  hud.appendChild(right);

  const prompt = document.createElement('div');
  prompt.className = 'hud-chip hud-prompt';
  prompt.hidden = true;

  app.appendChild(hud);
  app.appendChild(prompt);

  function render() {
    xp.textContent = `XP ${progress.xp ?? 0}`;
    const total = LOCATIONS.length || 1;
    const pct = Math.round(((progress.visited || []).length / total) * 100);
    bar.style.width = `${Math.min(100, pct)}%`;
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
