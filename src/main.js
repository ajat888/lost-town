import './ui/theme.css';
import './ui/city.css';
import { loadProgress, saveProgress } from './game/progress.js';
import { createScene } from './game/scene.js';
import { createCity } from './game/city.js';
import { createPerfOverlay } from './ui/perf-overlay.js';

// Jalur utama sekarang mode kota (PRD §8). Modul karakter & minigame lama disimpan, tidak dimuat di sini.
function boot() {
  const app = document.getElementById('app');
  const canvasEl = document.getElementById('scene');
  if (!app || !canvasEl) {
    document.body.textContent =
      'Elemen #app atau #scene tidak ditemukan — periksa index.html.';
    return;
  }

  const progress = loadProgress();
  const { scene, camera, renderer, start } = createScene(canvasEl, app);
  const city = createCity({ scene, camera, renderer, app, progress });
  const perf = new URLSearchParams(window.location.search).get('perf') === '1'
    ? createPerfOverlay({ app, renderer })
    : null;

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    city.markDirty();
  });
  window.addEventListener('pagehide', () => saveProgress(progress));

  // Loop tetap jalan (ringan: hanya logika & HUD), tetapi scene 3D hanya digambar saat berubah.
  function tick(now) {
    city.update(Date.now());
    if (city.consumeDirty()) {
      renderer.render(scene, camera);
      perf?.rendered();
    }
    perf?.loop(now);
    requestAnimationFrame(tick);
  }
  start();
  requestAnimationFrame(tick);
}

boot();
