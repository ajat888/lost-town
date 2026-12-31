// Dialog NPC di atas HUD: sapaan → daftar kosakata kontekstual → tombol CTA.
// Tombol terakhir memanggil onClose; pemanggil lalu membuka mini-game.
const ICON_TAG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg>`;

export function createDialog({ app, name, text, words = [], button = 'Lanjut', onClose }) {
  const root = app || document.getElementById('app') || document.body;

  const el = document.createElement('div');
  el.className = 'panel dialog';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', name || 'Dialog');

  const title = document.createElement('div');
  title.className = 'dialog__name';
  title.textContent = name || '';

  const body = document.createElement('div');
  const actions = document.createElement('div');
  actions.className = 'dialog__choices';

  el.append(title, body, actions);
  root.appendChild(el);

  let closed = false;
  function finish() {
    if (closed) return;
    closed = true;
    el.remove();
    if (onClose) onClose();
  }

  function makeBtn(label, fn, cls = 'btn') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.textContent = label;
    btn.addEventListener('click', fn);
    return btn;
  }

  function greet() {
    body.className = 'dialog__text';
    body.textContent = text || '';
    if (words.length) actions.replaceChildren(makeBtn('Lihat kata baru', list, 'btn btn--ghost'));
    else actions.replaceChildren(makeBtn(button, finish));
  }

  function list() {
    body.className = 'dialog__words';
    body.replaceChildren();
    const head = document.createElement('div');
    head.className = 'dialog__words-head';
    head.innerHTML = `${ICON_TAG}<span>KATA BARU</span>`;
    body.appendChild(head);
    for (const w of words) {
      const row = document.createElement('div');
      row.className = 'dialog__word';
      const en = document.createElement('strong');
      en.textContent = w.en;
      const id = document.createElement('span');
      id.textContent = ` — ${w.id}`;
      row.append(en, id);
      if (w.example) {
        const ex = document.createElement('div');
        ex.className = 'dialog__example';
        ex.textContent = w.example;
        row.appendChild(ex);
      }
      body.appendChild(row);
    }
    actions.replaceChildren(makeBtn(button, finish));
  }

  greet();
  return { el, close: finish };
}
