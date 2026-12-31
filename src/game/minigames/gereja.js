// Minigame gereja: coba dengar bunyi (saat ini tanpa suara)
export function run(ctx, loc) {
  const { scene, player, hud } = ctx;

  ctx.hud.hidePrompt();
  hud.showPrompt();

  // Suasana: gedung sederhana, tiang-tiang tinggi
  scene.clear();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshLambertMaterial({ color: '#C8A97E' })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Atap piramida
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(6, 8, 4),
    new THREE.MeshLambertMaterial({ color: '#2E3A4F' })
  );
  roof.position.y = 4;
  scene.add(roof);

  // Tiang-kolom
  for (let i = 0; i < 4; i++) {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 6),
      new THREE.MeshLambertMaterial({ color: '#C8A97E' })
    );
    col.position.set((i % 2 === 0 ? -1 : 1) * 4, 3, (i >= 2 ? -1 : 1) * 4);
    col.rotation.y = i % 2 === 0 ? Math.PI / 2 : 0;
    scene.add(col);
  }

  player.mesh.position.set(0, 0.7, 0);

  hud.setPrompt('[Gereja] — temui suara mimpi di dalam');
  hud.showPrompt();

  let handled = false;
  function checkInteract() {
    if (!handled && player.consumeInteract()) {
      handled = true;
      hud.setPrompt('Suara tanpanya. Tidak ada mimpi di sini.');
      // Cek flag — belum ada progress
      if (!ctx.progress) {
        ctx.progress = {};
        ctx.progress.gerejaHeard = true;
      }
      player.setLocked(false);
      setTimeout(() => { hud.hidePrompt(); }, 1500);
    }
  }

  function tick() {
    checkInteract();
    hud.setPrompt('[E] — dengar di tengah');
    renderer.render(scene, ctx.camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
