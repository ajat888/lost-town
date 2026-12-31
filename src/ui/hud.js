import './theme.css';

function createHud({ app, progress }) {
  const hud = document.createElement('div');
  hud.className = 'hud';
  app.appendChild(hud);

  function setPrompt(text) {
    const old = hud.querySelector('.hud-prompt');
    if (old) old.remove();
    if (!text) return;
    const el = document.createElement('div');
    el.className = 'hud-chip hud-prompt';
    el.textContent = text;
    hud.appendChild(el);
  }

  function hidePrompt() {
    const old = hud.querySelector('.hud-prompt');
    if (old) old.remove();
  }

  // Progress bar sederhana di pojok kanan
  const pb = document.createElement('div');
  pb.style.cssText = `position:absolute;right:var(--sp-4);bottom:var(--sp-4);background:#fff;height:20px;width:160px;border-radius:var(--r);border:var(--bw) solid var(--c-ink);box-shadow:var(--shadow);overflow:hidden;padding:var(--sp-1) 0;`;
  pb.innerHTML = `<div style="height:100%;width:0%;background:#A65D45;transition:width .3s;"></div>`;
  hud.appendChild(pb);

  function updateProgress(progress) {
    const bar = pb.querySelector('div');
    if (!bar) return;
    const visitedCount = progress.visited.length;
    const totalLOC = /* total LOC count known here or just compute */ 4;
    const pct = totalLOC ? Math.round((visitedCount / totalLOC) * 100) : 0;
    bar.style.width = `${pct}%`;
  }

  return {
    setPrompt,
    hidePrompt,
    updateProgress,
  };
}

export { createHud };
