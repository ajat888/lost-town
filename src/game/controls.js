// Kontrol sentuh ala battle royale: joystick dinamis (muncul di titik sentuh) + tombol aksi bulat.
const STICK_R = 48;

const ICON_TARGET = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`;

function el(tag, cls) {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}

export function createTouchControls(app) {
  const wrap = el('div', 'controls');
  const zone = el('div', 'touch-zone');
  const ring = el('div', 'joy-ring');
  const knob = el('div', 'joy-knob');
  ring.hidden = true;
  ring.appendChild(knob);
  zone.appendChild(ring);

  const btn = el('button', 'act-btn');
  btn.type = 'button';
  btn.hidden = true;
  btn.innerHTML = `${ICON_TARGET}<span>Interaksi</span>`;
  wrap.append(zone, btn);
  app.appendChild(wrap);

  const joy = { active: false, id: -1, ox: 0, oy: 0, dx: 0, dy: 0 };
  let interact = false;
  let locked = false;

  function resetJoy() {
    joy.active = false;
    joy.id = -1;
    joy.dx = 0;
    joy.dy = 0;
    ring.hidden = true;
    knob.style.transform = '';
  }

  zone.addEventListener('pointerdown', (e) => {
    if (locked) return;
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    const r = zone.getBoundingClientRect();
    joy.active = true;
    joy.id = e.pointerId;
    joy.ox = e.clientX;
    joy.oy = e.clientY;
    joy.dx = 0;
    joy.dy = 0;
    ring.style.left = `${e.clientX - r.left}px`;
    ring.style.top = `${e.clientY - r.top}px`;
    knob.style.transform = '';
    ring.hidden = false;
  });

  zone.addEventListener('pointermove', (e) => {
    if (!joy.active || e.pointerId !== joy.id) return;
    const dx = e.clientX - joy.ox;
    const dy = e.clientY - joy.oy;
    const len = Math.hypot(dx, dy);
    const k = len > STICK_R ? STICK_R / len : 1;
    const x = dx * k;
    const y = dy * k;
    knob.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    joy.dx = x / STICK_R;
    joy.dy = y / STICK_R;
  });

  zone.addEventListener('pointerup', (e) => {
    if (e.pointerId === joy.id) resetJoy();
  });
  zone.addEventListener('pointercancel', (e) => {
    if (e.pointerId === joy.id) resetJoy();
  });

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!locked) interact = true;
  });

  function pressInteract() {
    if (!locked) interact = true;
  }

  function consumeInteract() {
    const p = interact;
    interact = false;
    return p;
  }

  // Tombol aksi hanya muncul saat dekat marker; ring menyala sebagai highlight.
  function setNear(near) {
    const show = !locked && !!near;
    btn.hidden = !show;
    btn.classList.toggle('is-near', show);
    if (!near) interact = false;
    else if (near.data && near.data.name) btn.setAttribute('aria-label', `Interaksi ${near.data.name}`);
  }

  function setLocked(v) {
    locked = v;
    interact = false;
    resetJoy();
    wrap.hidden = v;
  }

  return { joy, pressInteract, consumeInteract, setNear, setLocked };
}
