// Dialog NPC / feedback di atas HUD — satu panel, satu tombol lanjut.
export function createDialog({ app, name, text, button = 'Lanjut', onClose }) {
  const root = app || document.getElementById('app') || document.body;

  const el = document.createElement('div');
  el.className = 'panel dialog';

  const title = document.createElement('div');
  title.className = 'dialog__name';
  title.textContent = name || '';

  const body = document.createElement('div');
  body.className = 'dialog__text';
  body.textContent = text || '';

  const actions = document.createElement('div');
  actions.className = 'dialog__choices';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn';
  btn.textContent = button;
  actions.appendChild(btn);

  el.append(title, body, actions);
  root.appendChild(el);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    el.remove();
    if (onClose) onClose();
  }
  btn.addEventListener('click', close);

  return { el, close };
}
