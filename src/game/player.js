// Pemain: avatar humanoid, kontrol (joystick & keyboard), dan kamera over-shoulder ala PUBG.
import * as THREE from 'three';
import { buildAvatar } from './avatar.js';
import { buildMarker } from './marker.js';
import { createTouchControls } from './controls.js';
import { updateOccluders } from './occlusion.js';

const SPEED = 5;
const BOUND = 15;
const CAM_SIDE = 0.9; // geser ke kanan → karakter tampil di sisi kiri layar
const CAM_UP = 3.0;
const CAM_BACK = 5.6;
const LOOK_SIDE = 0.45; // lookAt digeser ke kanan layar → avatar tampil di sepertiga kiri
const LOOK_Y = 1.6;
const TAU = Math.PI * 2;

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return a + d * t;
}

export function createPlayer({ scene, camera, app }) {
  const avatar = buildAvatar();
  scene.add(avatar);
  const pos = avatar.position;
  const touch = createTouchControls(app);
  const state = { locked: false, yaw: 0, phase: 0, mix: 0, keys: {} };

  window.addEventListener('keydown', (e) => {
    state.keys[e.code] = true;
    if (e.code === 'Space' && !e.repeat) touch.pressInteract();
  });
  window.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
  });

  const markers = [];
  const camGoal = new THREE.Vector3();
  const lookNow = new THREE.Vector3(0, LOOK_Y, 0);
  const lookGoal = new THREE.Vector3();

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
      const d = Math.hypot(m.mesh.position.x - pos.x, m.mesh.position.z - pos.z);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  function animateMarkers(t) {
    for (const m of markers) {
      const u = m.mesh.userData;
      u.flag.rotation.y = Math.sin(t * 2.2 + m.mesh.position.x) * 0.35;
      u.icon.rotation.y = t * 1.4;
      u.icon.position.y = 3.25 + Math.sin(t * 2.4 + m.mesh.position.z) * 0.09;
      u.ring.emissiveIntensity = 0.6 + Math.sin(t * 3 + m.mesh.position.x) * 0.25;
    }
  }

  function readInput() {
    let ix = 0;
    let iz = 0;
    if (!state.locked) {
      const k = state.keys;
      if (k.KeyA || k.ArrowLeft) ix -= 1;
      if (k.KeyD || k.ArrowRight) ix += 1;
      if (k.KeyW || k.ArrowUp) iz -= 1;
      if (k.KeyS || k.ArrowDown) iz += 1;
      ix += touch.joy.dx;
      iz += touch.joy.dy;
    }
    return [ix, iz];
  }

  function animateBody(t) {
    const P = avatar.userData.parts;
    const swing = Math.sin(state.phase) * 0.7 * state.mix;
    P.legL.rotation.x = swing;
    P.legR.rotation.x = -swing;
    P.armL.rotation.x = -swing * 0.8;
    P.armR.rotation.x = swing * 0.8;
    P.body.position.y = Math.abs(Math.sin(state.phase)) * 0.05 * state.mix;
    P.torso.scale.y = 1 + Math.sin(t * 2.2) * 0.012 * (1 - state.mix);
  }

  function followCamera(dt) {
    camGoal.set(pos.x + CAM_SIDE, CAM_UP, pos.z - CAM_BACK);
    const k = 1 - Math.exp(-dt * 6);
    camera.position.lerp(camGoal, k);
    lookGoal.set(pos.x - LOOK_SIDE, LOOK_Y, pos.z);
    lookNow.lerp(lookGoal, k);
    camera.lookAt(lookNow);
  }

  function update(dt) {
    const t = performance.now() / 1000;
    animateMarkers(t);

    const [jx, jz] = readInput();
    // Input relatif kamera: atas layar = arah pandang, kanan layar = kanan kamera.
    // Tanpa ini, geser kanan menggerakkan avatar ke kiri layar (kamera menghadap +Z).
    const fx = lookNow.x - camera.position.x;
    const fz = lookNow.z - camera.position.z;
    const fl = Math.hypot(fx, fz) || 1;
    const ux = fx / fl;
    const uz = fz / fl;
    const ix = -uz * jx - ux * jz;
    const iz = ux * jx - uz * jz;
    const mag = Math.hypot(ix, iz);
    const moving = mag > 0.05;
    const s = moving ? Math.min(1, mag) : 0;
    if (moving) {
      const dirX = ix / mag;
      const dirZ = iz / mag;
      pos.x += dirX * SPEED * s * dt;
      pos.z += dirZ * SPEED * s * dt;
      state.yaw = lerpAngle(state.yaw, Math.atan2(dirX, dirZ), 1 - Math.exp(-dt * 12));
    }
    state.mix += (s - state.mix) * (1 - Math.exp(-dt * 10));
    state.phase += dt * (3 + 8 * state.mix);

    pos.x = THREE.MathUtils.clamp(pos.x, -BOUND, BOUND);
    pos.z = THREE.MathUtils.clamp(pos.z, -BOUND, BOUND);
    avatar.rotation.y = state.yaw;

    animateBody(t);
    followCamera(dt);
    updateOccluders(scene, camera, pos);
  }

  function consumeInteract() {
    return touch.consumeInteract();
  }

  function setNear(near) {
    touch.setNear(near);
  }

  function setLocked(v) {
    state.locked = v;
    state.mix = 0;
    touch.setLocked(v);
  }

  return {
    mesh: avatar,
    addMarker,
    nearestMarker,
    update,
    consumeInteract,
    setNear,
    setLocked,
  };
}
