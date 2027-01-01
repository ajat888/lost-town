import './ui/theme.css';
import './ui/city.css';
import { loadProgress, saveProgress } from './game/progress.js';
import { createScene } from './game/scene.js';
import { createCity } from './game/city.js';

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

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });
  window.addEventListener('pagehide', () => saveProgress(progress));

  function tick() {
    city.update(Date.now());
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  start();
  tick();
}

boot();
