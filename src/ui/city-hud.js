// HUD kota (DOM): koin, populasi, dan panel info bangunan. Gaya mengikuti theme.css (panel gelap, aksen emas).

const ICON_COIN = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7.5v9"/></svg>`;
const ICON_POP = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/></svg>`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function createCityHud({ app }) {
  const stats = el('div', 'hud-chip city-stats');
  const coins = el('span', 'hud-stat');
  const pop = el('span', 'hud-stat');
  stats.append(coins, pop);

  const info = el('div', 'panel city-info');
  info.hidden = true;
  const infoTitle = el('div', 'city-info__title');
  const infoBody = el('div', 'city-info__body');
  const infoBtn = el('button', 'btn');
  infoBtn.type = 'button';
  info.append(infoTitle, infoBody, infoBtn);

  const toast = el('div', 'city-toast');
  toast.hidden = true;

  app.append(stats, info, toast);

  function update(progress) {
    coins.innerHTML = `${ICON_COIN}<span>${Math.floor(progress.coins || 0)}</span>`;
    pop.innerHTML = `${ICON_POP}<span>${progress.population || 0}</span>`;
    coins.setAttribute('aria-label', `Koin ${Math.floor(progress.coins || 0)}`);
    pop.setAttribute('aria-label', `Populasi ${progress.population || 0}`);
  }

  // lines: array teks. action: { label, onClick } atau null.
  function showInfo(title, lines, action) {
    infoTitle.textContent = title;
    infoBody.replaceChildren(...lines.map((t) => el('div', null, t)));
    if (action) {
      infoBtn.hidden = false;
      infoBtn.textContent = action.label;
      infoBtn.disabled = !!action.disabled;
      infoBtn.onclick = action.onClick;
    } else {
      infoBtn.hidden = true;
      infoBtn.onclick = null;
    }
    info.hidden = false;
  }

  function hideInfo() {
    info.hidden = true;
    infoBtn.onclick = null;
  }

  let toastTimer = null;
  function showToast(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2200);
  }

  return { update, showInfo, hideInfo, showToast, isInfoOpen: () => !info.hidden };
}
