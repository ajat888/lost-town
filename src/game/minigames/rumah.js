// Minigame rumah: cari kunci tersembunyi
export function run(ctx, loc) {
  const { scene, player, hud } = ctx;

  // Panel dialog
  ctx.hud.hidePrompt();

  // Suasana: 4 dinding panel, 1 punya kunci
  scene.clear();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshLambertMaterial({ color: '#C8A97E' })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const walls = [];
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Mesh(
      new THREE.BoxGeometry(20, 8, 1),
      new THREE.MeshLambertMaterial({ color: '#A65D45' })
    );
    w.position.y = 4;
    scene.add(w);
    walls.push(w);
  }

  // Kunci tersembunyi di dinding kiri (indeks 0)
  const key = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.4, 0.2),
    new THREE.MeshLambertMaterial({ color: '#B5442E' })
  );
  key.position.set(-7, 2, 0);
  scene.add(key);
  key.userData = { type: 'key' };

  // Avatar pemain
  player.mesh.position.set(0, 0.7, 0);

  // UI prompt
  hud.setPrompt('[Rumah] — cari kunci yang tersembunyi');
  hud.showPrompt();

  // Interaksi
  let interactHandled = false;
  function checkInteract() {
    if (!interactHandled && player.consumeInteract()) {
      interactHandled = true;
      // Cek apakah pemain menyentuh kunci
      const keyBox = new THREE.Box3().setFromObject(key);
      const playerBox = new THREE.Box3(
        new THREE.Vector3(-0.5, 0, -0.5),
        new THREE.Vector3(0.5, 1, 0.5)
      ).setFromObject(player.mesh);
      if (keyBox.intersectsBox(playerBox)) {
        hud.setPrompt('Kunci ditemukan! Pulang ke gerbang.');
        // Tandai progres
        ctx.progress = ctx.progress || {};
        ctx.progress.keyRumah = true;
        player.setLocked(false);
        // Selesai — kembali ke loop
        setTimeout(() => { hud.hidePrompt(); }, 1500);
      } else {
        hud.setPrompt('Kunci tidak di sini. Cari lagi.');
      }
    }
  }

  // Loop interaksi tiap frame
  function tick() {
    checkInteract();
    hud.setPrompt('[E] — cek di sekitar');
    renderer.render(scene, ctx.camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
