// Oklusi kamera sederhana: pohon & tiang lampu yang berdiri di antara kamera dan pemain disembunyikan agar tidak menutupi layar.
// scene.userData.occluders diisi oleh props.js; updateOccluders dipanggil tiap frame dari player.js.
export function updateOccluders(scene, camera, player) {
  const list = scene.userData.occluders;
  if (!list) return;
  const ax = camera.position.x;
  const az = camera.position.z;
  const dx = player.x - ax;
  const dz = player.z - az;
  const len2 = dx * dx + dz * dz || 1;
  for (const o of list) {
    const t = ((o.x - ax) * dx + (o.z - az) * dz) / len2;
    let blocking = false;
    if (t > 0.1 && t < 0.95) {
      const px = ax + dx * t - o.x;
      const pz = az + dz * t - o.z;
      blocking = Math.hypot(px, pz) < o.r;
    }
    o.obj.visible = !blocking;
  }
}
