// Minigame pasar: tebak harga pasar
export function run(ctx, loc) {
  const { scene, player, hud } = ctx;

  ctx.hud.hidePrompt();
  hud.showPrompt();

  // Suasana: barisan lapak (kotak)
  scene.clear();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshLambertMaterial({ color: '#C8A97E' })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const stallColors = ['#A65D45', '#E8B04B', '#4F7A3E', '#2E3A4F'];
  for (let i = 0; i < 4; i++) {
    const stall = new THREE.Mesh(
      new THREE.BoxGeometry(4, 3, 4),
      new THREE.MeshLambertMaterial({ color: stallColors[i] })
    );
    stall.position.set((i - 1.5) * 5, 1.5, -8);
    scene.add(stall);
  }

  player.mesh.position.set(0, 0.7, 0);

  hud.setPrompt('[Pasar] — tebak berapa harga roti hari ini');
  hud.showPrompt();

  let handled = false;
  function checkInteract() {
    if (!handled && player.consumeInteract()) {
      handled = true;
      // Simple: player harus menekan di salah satu stall (tebak warna)
      // Cek stall mana yang paling dekat
      let bestStall = null, bestDist = 1e9;
      for (const s of scene.children) {
        if (s.isMesh && s.geometry && s.geometry.type === 'BoxGeometry') {
          const d = Math.hypot(player.mesh.position.x - s.position.x, player.mesh.position.z - s.position.z);
          if (d < bestDist) { bestDist = d; bestStall = s; }
        }
      }
      if (bestStall && bestDist < 4) {
        // Tebak benar: stall merah (index 0) = harga benar
        const stallIndex = scene.children.indexOf(bestStall);
        if (stallIndex === 2) {
          hud.setPrompt('Betul! Harga hari ini: $12');
          ctx.progress = ctx.progress || {};
          ctx.progress.pasarCorrect = true;
          player.setLocked(false);
          setTimeout(() => { hud.hidePrompt(); }, 1500);
        } else {
          hud.setPrompt('Salah. Coba lapak lain.');
          handled = false;
        }
      } else {
        hud.setPrompt('Lepaskan lebih dekat ke salah satu lapak.');
      }
    }
  }

  function tick() {
    checkInteract();
    hud.setPrompt('[E] — pilih lapak');
    renderer.render(scene, ctx.camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
