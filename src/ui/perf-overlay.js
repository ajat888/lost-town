// Penghitung performa (DOM): FPS loop, render per detik, draw call, dan triangle dari renderer.info.
// Hanya aktif dengan ?perf=1 di URL. Dipakai untuk mengukur di HP (PRD §6.2), bukan untuk pemain.
export function createPerfOverlay({ app, renderer }) {
  const el = document.createElement('div');
  el.className = 'perf';
  el.textContent = 'perf: mengukur...';
  app.appendChild(el);

  let loopFrames = 0;
  let renders = 0;
  let windowStart = performance.now();
  let loopFps = 0;
  let rendersPerSec = 0;

  // Dipanggil tiap frame loop (rAF), walau scene tidak digambar ulang.
  function loop(now) {
    loopFrames += 1;
    const elapsed = now - windowStart;
    if (elapsed >= 1000) {
      loopFps = Math.round((loopFrames * 1000) / elapsed);
      rendersPerSec = Math.round((renders * 1000) / elapsed);
      loopFrames = 0;
      renders = 0;
      windowStart = now;
      const info = renderer.info.render;
      el.textContent =
        `FPS ${loopFps} · render/dtk ${rendersPerSec} · draw ${info.calls} · tri ${info.triangles}`;
    }
  }

  // Dipanggil setiap kali scene benar-benar digambar.
  function rendered() {
    renders += 1;
  }

  return { loop, rendered };
}
