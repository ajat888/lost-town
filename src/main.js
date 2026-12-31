import './ui/theme.css';
import { loadProgress } from './game/progress.js';
import { LOCATIONS } from './game/locations.js';
import { createScene } from './game/scene.js';
import { createPlayer } from './game/player.js';
import { createHud } from './ui/hud.js';

function boot() {
  const app = document.getElementById('app');
  const canvasEl = document.getElementById('scene');
  if (!app || !canvasEl) {
    document.body.textContent =
      'Elemen #app atau #scene tidak ditemukan — periksa index.html.';
    return;
  }

  // 1. progress
  const progress = loadProgress();

  // 2. scene (pakai canvas yang sama dengan index.html)
  const { scene, camera, renderer, clock, start } = createScene(canvasEl, app);

  // 3. player (kontrol sentuh + kamera over-shoulder)
  const player = createPlayer({ scene, camera, app });

  // 4. HUD
  const hud = createHud({ app, progress });

  // 5. lokasi — penanda 3D tiap lokasi
  const markers = LOCATIONS.map((loc) => player.addMarker(loc));

  // 6. resize
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  // 7. loop
  let busy = false;
  function tick() {
    const dt = clock.getDelta();
    player.update(dt);

    const far = player.nearestMarker(markers, 9);
    hud.setZone(far ? far.data.name : 'Kota Hilang');

    if (!busy && performance.now() >= promptBlock) {
      const near = player.nearestMarker(markers, 2.5);
      hud.setPrompt(near ? `[${near.data.name}] — tekan Interaksi` : null);
      player.setNear(near);
      if (near && player.consumeInteract()) {
        busy = true;
        hud.hidePrompt();
        player.setNear(null);
        enterLocation(near.data, { scene, camera, player, hud, progress })
          .finally(() => {
            busy = false;
            hud.hidePrompt();
            player.setNear(null);
          });
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  start();
  tick();
}

// Saat error minigame, prompt error jangan ditimpa loop selama 2,5 detik.
let promptBlock = 0;

async function enterLocation(loc, ctx) {
  // Dinamis impor minigame sesuai lokasi — biar bundle awal kecil
  ctx.hud.hidePrompt();
  ctx.player.setLocked(true);
  try {
    const mod = await import(`./game/minigames/${loc.minigame}.js`);
    if (typeof mod.run !== 'function') throw new Error('modul tanpa run()');
    await mod.run(ctx, loc);
  } catch {
    promptBlock = performance.now() + 2500;
    ctx.hud.setPrompt(`[${loc.name}] — mini-game gagal dimuat`);
    setTimeout(() => ctx.hud.hidePrompt(), 2500);
  } finally {
    ctx.player.setLocked(false);
  }
}

boot();
