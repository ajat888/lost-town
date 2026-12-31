import * as THREE from 'three';

// Player: avatar sederhana + kontrol sentuh (virtual joystick kiri, interact kanan)
// Posisi kamera mengikuti dari atas-belakang.
export function createPlayer({ scene, camera, app }) {
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.4, 0.9, 4, 8),
    new THREE.MeshLambertMaterial({ color: '#F4EDE0' })
  );
  mesh.position.set(0, 0.7, 0);
  mesh.castShadow = true;
  scene.add(mesh);

  const state = {
    pos: mesh.position,
    locked: false,
    joystick: { active: false, dx: 0, dy: 0 },
    interactPressed: false,
  };

  // === Marker (penanda lokasi) ===
  function addMarker(loc) {
    const g = new THREE.Group();
    // Pedestal batu sebagai penanda lokasi
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.95, 0.35, 6),
      new THREE.MeshLambertMaterial({ color: '#7A6E5D', flatShading: true })
    );
    base.position.y = 0.175;
    g.add(base);
    // Tiang
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 3),
      new THREE.MeshLambertMaterial({ color: '#A65D45' })
    );
    pole.position.y = 1.5;
    g.add(pole);
    // Bola di puncak — kelip saat dekat
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 12, 12),
      new THREE.MeshLambertMaterial({ color: '#E8B04B' })
    );
    ball.position.y = 3;
    g.add(ball);
    g.position.set(loc.position.x, 0, loc.position.z);
    g.userData = { data: loc, ball };
    scene.add(g);
    return { data: loc, mesh: g, ball };
  }

  function nearestMarker(markers, radius) {
    let best = null;
    let bestDist = radius;
    for (const m of markers) {
      const d = state.pos.distanceTo(m.mesh.position);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  // === Kontrol sentuh ===
  function initTouch() {
    app.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        // Setengah kiri layar = joystick, kanan = interact
        if (t.clientX < window.innerWidth / 2) {
          state.joystick.active = true;
          state.joystick.id = t.identifier;
          state.joystick.ox = t.clientX;
          state.joystick.oy = t.clientY;
          state.joystick.dx = 0;
          state.joystick.dy = 0;
        } else {
          state.interactPressed = true;
        }
      }
    }, { passive: true });

    app.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === state.joystick.id) {
          const dx = t.clientX - state.joystick.ox;
          const dy = t.clientY - state.joystick.oy;
          // Normalisasi, radius max 50px
          const len = Math.hypot(dx, dy);
          const cap = Math.min(1, len / 50);
          state.joystick.dx = len > 0 ? (dx / len) * cap : 0;
          state.joystick.dy = len > 0 ? (dy / len) * cap : 0;
        }
      }
    }, { passive: true });

    app.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === state.joystick.id) {
          state.joystick.active = false;
          state.joystick.dx = 0;
          state.joystick.dy = 0;
        }
      }
    }, { passive: true });

    // Fallback keyboard (desktop)
    const keys = {};
    window.addEventListener('keydown', (e) => { keys[e.code] = true; });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });
    state.keys = keys;
  }
  initTouch();

  function update(dt) {
    if (state.locked) return;

    let mx = 0, mz = 0;
    // Keyboard dulu
    if (state.keys) {
      if (state.keys['KeyW'] || state.keys['ArrowUp']) mz -= 1;
      if (state.keys['KeyS'] || state.keys['ArrowDown']) mz += 1;
      if (state.keys['KeyA'] || state.keys['ArrowLeft']) mx -= 1;
      if (state.keys['KeyD'] || state.keys['ArrowRight']) mx += 1;
      if (state.keys['Space']) state.interactPressed = true;
    }
    // Joystick
    if (state.joystick.active) {
      mx += -state.joystick.dx;
      mz += state.joystick.dy;
    }

    const speed = 5;
    state.pos.x += mx * speed * dt;
    state.pos.z += mz * speed * dt;

    // Batasi di area kota (±15 unit)
    state.pos.x = THREE.MathUtils.clamp(state.pos.x, -15, 15);
    state.pos.z = THREE.MathUtils.clamp(state.pos.z, -15, 15);

    // Kamera: dari atas-belakang
    camera.position.set(state.pos.x, 8, state.pos.z + 12);
    camera.lookAt(state.pos.x, 0, state.pos.z);
  }

  function consumeInteract() {
    const p = state.interactPressed;
    state.interactPressed = false;
    return p;
  }

  function setLocked(locked) {
    state.locked = locked;
  }

  return {
    mesh,
    addMarker,
    nearestMarker,
    update,
    consumeInteract,
    setLocked,
  };
}
