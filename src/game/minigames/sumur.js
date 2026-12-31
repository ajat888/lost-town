// Minigame sumur: alih-alih air di dasar sumur
export function run(ctx, loc) {
  const { scene, player, hud } = ctx;

  ctx.hud.hidePrompt();

  // Suasana: buul sumur dalam
  scene.clear();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshLambertMaterial({ color: '#7A6E5D' })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Kemilau air (plane berkilau)
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshLambertMaterial({ color: '#4F7A3E', transparent: true, opacity: 0.6 })
  );
  water.position.y = 0.05;
  water.rotation.x = -Math.PI / 2;
  scene.add(water);

  // Diagonal dinding sumur
  const wall1 = new THREE.Mesh(
    new THREE.BoxGeometry(16, 8, 2),
    new THREE.MeshLambertMaterial({ color: '#7A6E5D' })
  );
  wall1.position.y = 4;
  wall1.rotation.z = Math.PI / 4;
  scene.add(wall1);

  const wall2 = new THREE.Mesh(
    new THREE.BoxGeometry(16, 8, 2),
    new THREE.MeshLambertMaterial({ color: '#7A6E5D' })
  );
  wall2.position.y = 4;
  wall2.rotation.z = -Math.PI / 4;
  scene.add(wall2);

  // Embal / objek di dasar
  const bucket = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1.5),
    new THREE.MeshLambertMaterial({ color: '#A65D45' })
  );
  bucket.position.set(2, 0.5, 2);
  scene.add(bucket);

  // Badak di dasar (objek tertukang)
  const rock = new THREE.Mesh(
    new THREE.SphereGeometry(1, 12, 12),
    new THREE.MeshLambertMaterial({ color: '#B5442E' })
  );
  rock.position.set(-3, 0.5, -2);
  scene.add(rock);
  rock.userData = { type: 'relic' };

  player.mesh.position.set(0, 0.7, 0);

  hud.setPrompt('[Sumur] — temukan objek tersembunyi di dasar');
  hud.showPrompt();

  let handled = false;
  function checkInteract() {
    if (!handled && player.consumeInteract()) {
      handled = true;
      // Cek di sekitar pemain (sphere check sederhana)
      const relicBox = new THREE.Box3().setFromObject(rock);
      const px = player.mesh.position.x;
      const pz = player.mesh.position.z;
      // Radius deteksi 3 unit
      if (Math.hypot(px - rock.position.x, pz - rock.position.z) < 3) {
        hud.setPrompt('Kamu menemukan relics di dasar sumur!');
        ctx.progress = ctx.progress || {};
        ctx.progress.sumurFound = true;
        player.setLocked(false);
        setTimeout(() => { hud.hidePrompt(); }, 1500);
      } else {
        hud.setPrompt('Air ini keras. Cari lagi di sudut-sudut.');
      }
    }
  }

  function tick() {
    checkInteract();
    hud.setPrompt('[E] — cari di sekitar');
    renderer.render(scene, ctx.camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
