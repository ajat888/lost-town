import { loadProgress } from './game/progress.js';
import { LOCATIONS } from './game/locations.js';
import { createScene } from './game/scene.js';
import { createPlayer } from './game/player.js';
import { createHud } from './ui/hud.js';

const app = document.getElementById('app');

async function boot() {
  // 1. progress
  const progress = loadProgress();

  // 2. scene
  const { scene, camera, renderer, clock, start } = createScene(
    document.getElementById('scene'),
    app
  );

  // 3. player (kontrol sentuh)
  const player = createPlayer({ scene, camera, app });

  // 4. HUD
  const hud = createHud({ app, progress });

  // 5. lokasi — sementara render penanda tiap lokasi
  const markers = LOCATIONS.map((loc) => player.addMarker(loc));

  // 6. resize
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  // 7. loop
  function tick() {
    const dt = clock.getDelta();
    player.update(dt);

    const near = player.nearestMarker(markers, 2.5);
    hud.setPrompt(near ? `[${near.data.name}] — tekan` : null);
    if (near && player.consumeInteract()) {
      enterLocation(near.data, { scene, camera, player, hud, progress });
    }

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  start();
  tick();
}

async function enterLocation(loc, ctx) {
  // Dinamis impor minigame sesuai lokasi — biar bundle awal kecil
  const mod = await import(`./game/minigames/${loc.minigame}.js`);
  ctx.hud.hidePrompt();
  ctx.player.setLocked(true);
  await mod.run(ctx, loc);
  ctx.player.setLocked(false);
}

boot();
