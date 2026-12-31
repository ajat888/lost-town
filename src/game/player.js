import * as THREE from 'three';

// Warna dari token theme.css
const C = {
  paper: '#F4EDE0',
  ink: '#1A1410',
  brick: '#A65D45',
  muted: '#7A6E5D',
  dusk: '#E8B04B',
  ok: '#4F7A3E',
};

const mat = (color, extra = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

function shadowed(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Siluet manusiawi low-poly: badan + kepala + 2 kaki + 2 lengan.
function buildAvatar() {
  const g = new THREE.Group();
  const coat = mat(C.paper);
  const dark = mat(C.ink);
  const skin = mat('#E0B68C');

  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.34), coat));
  body.position.y = 1.0;
  g.add(body);

  const head = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), skin));
  head.position.y = 1.66;
  g.add(head);

  const hat = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 6), mat(C.brick)));
  hat.position.y = 1.9;
  g.add(hat);

  const legGeo = new THREE.BoxGeometry(0.2, 0.58, 0.22);
  const legL = shadowed(new THREE.Mesh(legGeo, dark));
  legL.position.set(-0.16, 0.29, 0);
  g.add(legL);
  const legR = shadowed(new THREE.Mesh(legGeo, dark));
  legR.position.set(0.16, 0.29, 0);
  g.add(legR);

  const armGeo = new THREE.BoxGeometry(0.14, 0.68, 0.16);
  const armL = shadowed(new THREE.Mesh(armGeo, coat));
  armL.position.set(-0.42, 1.02, 0);
  g.add(armL);
  const armR = shadowed(new THREE.Mesh(armGeo, coat));
  armR.position.set(0.42, 1.02, 0);
  g.add(armR);

  // Bayangan kontak (bulat tipis) agar avatar tidak "melayang".
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 10),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.18 })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.03;
  g.add(blob);

  g.userData.parts = { legL, legR, armL, armR, body, head };
  return g;
}

// Marker lokasi: pedestal batu + pilar + bendera, dengan animasi idle.
function buildMarker(loc) {
  const g = new THREE.Group();
  const stone = mat(C.muted);
  const stoneDark = mat('#5F5546');

  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.3, 6), stoneDark));
  base.position.y = 0.15;
  g.add(base);
  const step = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 0.22, 6), stone));
  step.position.y = 0.4;
  g.add(step);

  const pillar = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.0, 0.32), stone));
  pillar.position.y = 1.5;
  g.add(pillar);
  const cap = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), stoneDark));
  cap.position.y = 2.55;
  g.add(cap);

  // Bendera berayun + ikon berputar di puncak
  const flag = new THREE.Group();
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.4, 0.04),
    mat(loc.color || C.dusk, { emissive: loc.color || C.dusk, emissiveIntensity: 0.25 })
  );
  cloth.position.x = 0.33;
  flag.add(shadowed(cloth));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), mat(C.ink));
  pole.position.y = 0.45;
  flag.add(pole);
  flag.position.set(0, 2.62, 0);
  g.add(flag);

  const icon = shadowed(new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mat(loc.color || C.dusk)));
  icon.position.y = 3.25;
  g.add(icon);

  g.position.set(loc.position.x, 0, loc.position.z);
  g.userData = { data: loc, flag, icon };
  return g;
}

// Kontrol sentuh: joystick kiri bawah + tombol interaksi kanan bawah (muncul saat dekat marker).
function buildControls(app) {
  const wrap = document.createElement('div');
  wrap.className = 'controls';

  const stick = document.createElement('div');
  stick.className = 'stick';
  stick.setAttribute('aria-label', 'Joystick gerak');
  const knob = document.createElement('div');
  knob.className = 'stick__knob';
  stick.appendChild(knob);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ctrl-btn';
  btn.hidden = true;
  btn.textContent = 'Interaksi';

  wrap.append(stick, btn);
  app.appendChild(wrap);
  return { wrap, stick, knob, btn };
}

export function createPlayer({ scene, camera, app }) {
  const mesh = buildAvatar();
  mesh.position.set(0, 0, 0);
  scene.add(mesh);

  const state = {
    pos: mesh.position,
    locked: false,
    joystick: { active: false, id: -1, ox: 0, oy: 0, dx: 0, dy: 0 },
    interactPressed: false,
    walkPhase: 0,
    moving: false,
  };

  const markers = [];
  const tmpVec = new THREE.Vector3();
  function addMarker(loc) {
    const g = buildMarker(loc);
    scene.add(g);
    const entry = { data: loc, mesh: g };
    markers.push(entry);
    return entry;
  }

  function nearestMarker(list, radius) {
    let best = null;
    let bestDist = radius;
    for (const m of list) {
      m.mesh.getWorldPosition(tmpVec);
      const dx = tmpVec.x - state.pos.x;
      const dz = tmpVec.z - state.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  // === Kontrol sentuh (pointer) + keyboard ===
  const ui = buildControls(app);
  const STICK_R = 36;

  function moveStick(cx, cy) {
    const dx = cx - state.joystick.ox;
    const dy = cy - state.joystick.oy;
    const len = Math.hypot(dx, dy);
    const k = len > STICK_R ? STICK_R / len : 1;
    ui.knob.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`;
    state.joystick.dx = len > 0 ? dx / Math.max(len, STICK_R) : 0;
    state.joystick.dy = len > 0 ? dy / Math.max(len, STICK_R) : 0;
  }

  function endStick(e) {
    if (e.pointerId !== state.joystick.id) return;
    state.joystick.active = false;
    state.joystick.id = -1;
    state.joystick.dx = 0;
    state.joystick.dy = 0;
    ui.knob.style.transform = '';
  }

  ui.stick.addEventListener('pointerdown', (e) => {
    if (state.locked) return;
    e.preventDefault();
    ui.stick.setPointerCapture(e.pointerId);
    const r = ui.stick.getBoundingClientRect();
    state.joystick.active = true;
    state.joystick.id = e.pointerId;
    state.joystick.ox = r.left + r.width / 2;
    state.joystick.oy = r.top + r.height / 2;
    moveStick(e.clientX, e.clientY);
  });
  ui.stick.addEventListener('pointermove', (e) => {
    if (state.joystick.active && e.pointerId === state.joystick.id) moveStick(e.clientX, e.clientY);
  });
  ui.stick.addEventListener('pointerup', endStick);
  ui.stick.addEventListener('pointercancel', endStick);

  ui.btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!state.locked) state.interactPressed = true;
  });

  const keys = {};
  window.addEventListener('keydown', (e) => { keys[e.code] = true; });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  state.keys = keys;

  const parts = mesh.userData.parts;
  const camTarget = new THREE.Vector3(0, 3.5, 7);
  const lookNow = new THREE.Vector3(0, 1.1, 0);
  const lookTarget = new THREE.Vector3();

  function update(dt) {
    // Animasi idle marker tetap jalan walau player terkunci.
    const t = performance.now() / 1000;
    for (const m of markers) {
      const { flag, icon } = m.mesh.userData;
      if (flag) flag.rotation.y = Math.sin(t * 2.2 + m.mesh.position.x) * 0.35;
      if (icon) {
        icon.rotation.y = t * 1.4;
        icon.position.y = 3.25 + Math.sin(t * 2.4 + m.mesh.position.z) * 0.09;
      }
    }

    if (state.locked) return;

    let mx = 0, mz = 0;
    if (state.keys) {
      if (state.keys['KeyW'] || state.keys['ArrowUp']) mz -= 1;
      if (state.keys['KeyS'] || state.keys['ArrowDown']) mz += 1;
      if (state.keys['KeyA'] || state.keys['ArrowLeft']) mx -= 1;
      if (state.keys['KeyD'] || state.keys['ArrowRight']) mx += 1;
      if (state.keys['Space']) state.interactPressed = true;
    }
    if (state.joystick.active) {
      mx += state.joystick.dx;
      mz += state.joystick.dy;
    }

    const mag = Math.hypot(mx, mz);
    state.moving = mag > 0.05;
    if (state.moving) {
      const speed = 5;
      const step = (speed * dt) / Math.max(1, mag);
      state.pos.x += mx * step;
      state.pos.z += mz * step;
      // Hadap arah gerak
      mesh.rotation.y = Math.atan2(mx, mz);
      state.walkPhase += dt * 10 * Math.min(1, mag);
    } else {
      state.walkPhase *= Math.max(0, 1 - dt * 8);
    }

    // Batasi di area kota (ground 90x90, kota ±15)
    state.pos.x = THREE.MathUtils.clamp(state.pos.x, -15, 15);
    state.pos.z = THREE.MathUtils.clamp(state.pos.z, -15, 15);

    // Bob + ayun kaki/lengan
    const bob = state.moving ? Math.abs(Math.sin(state.walkPhase)) * 0.08 : 0;
    mesh.position.y = bob;
    const swing = state.moving ? Math.sin(state.walkPhase) * 0.5 : 0;
    parts.legL.rotation.x = swing;
    parts.legR.rotation.x = -swing;
    parts.armL.rotation.x = -swing * 0.7;
    parts.armR.rotation.x = swing * 0.7;

    // Kamera eye-level follow halus
    camTarget.set(state.pos.x, 3.5, state.pos.z + 7);
    lookTarget.set(state.pos.x, 1.1, state.pos.z);
    const k = 1 - Math.exp(-dt * 6);
    camera.position.lerp(camTarget, k);
    lookNow.lerp(lookTarget, k);
    camera.lookAt(lookNow);
  }

  function consumeInteract() {
    const p = state.interactPressed;
    state.interactPressed = false;
    return p;
  }

  // Tampilkan tombol interaksi hanya saat pemain dekat marker.
  function setNear(near) {
    ui.btn.hidden = state.locked || !near;
    if (!near) state.interactPressed = false;
    else if (near.data && near.data.name) ui.btn.setAttribute('aria-label', `Interaksi ${near.data.name}`);
  }

  function setLocked(locked) {
    state.locked = locked;
    state.interactPressed = false;
    state.joystick.active = false;
    state.joystick.dx = 0;
    state.joystick.dy = 0;
    ui.knob.style.transform = '';
    ui.wrap.hidden = locked;
  }

  return {
    mesh,
    addMarker,
    nearestMarker,
    update,
    consumeInteract,
    setNear,
    setLocked,
  };
}
