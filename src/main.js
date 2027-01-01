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
  const { scene, camera, renderer, start } = createScene(canvasEl, app, { decor: false });
  const city = createCity({ scene, camera, renderer, app, progress });
  const params = new URLSearchParams(window.location.search);
  const perf = params.get('perf') === '1' ? createPerfOverlay({ app, renderer }) : null;
  // ?lite=1: matikan lapisan CSS layar penuh dan jalankan logika 4 kali per detik (uji A/B di HP).
  const lite = params.get('lite') === '1';
  if (lite) document.body.classList.add('lite');

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    city.markDirty();
  });
  window.addEventListener('pagehide', () => saveProgress(progress));

  // Scene 3D hanya digambar saat berubah (penanda dirty dari city).
  function draw(now) {
    if (city.consumeDirty()) {
      renderer.render(scene, camera);
      perf?.rendered();
    }
    perf?.loop(now);
    requestAnimationFrame(draw);
  }

  start();
  requestAnimationFrame(draw);
  if (lite) {
    // Logika (timer, koin, HUD) cukup 4 kali per detik, tidak setiap frame.
    setInterval(() => city.update(Date.now()), 250);
  } else {
    // Default: logika ikut rAF seperti sebelumnya.
    const logic = () => {
      city.update(Date.now());
      requestAnimationFrame(logic);
    };
    requestAnimationFrame(logic);
  }
}

boot();
