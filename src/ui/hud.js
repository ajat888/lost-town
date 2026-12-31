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

  const stats = document.createElement('div');
  stats.className = 'hud-chip hud-stats';

  hud.appendChild(left);
  hud.appendChild(stats);

  const prompt = document.createElement('div');
  prompt.className = 'hud-chip hud-prompt';
  prompt.hidden = true;

  app.appendChild(hud);
  app.appendChild(prompt);

  function render() {
    xp.textContent = `XP ${progress.xp ?? 0}`;
    stats.textContent = `LVL ${progress.level ?? 1} · STREAK ${progress.streak ?? 0}`;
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
