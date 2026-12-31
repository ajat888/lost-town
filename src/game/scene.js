import * as THREE from 'three';

// Terima elemen canvas (atau id-nya); kalau tidak ada, buat dan tempel ke #app.
export function createScene(canvas, appEl) {
  let canvasEl = typeof canvas === 'string' ? document.getElementById(canvas) : canvas;
  if (!canvasEl) {
    canvasEl = document.createElement('canvas');
    canvasEl.id = 'scene';
  }
  // Canvas wajib di dalam #app supaya HUD & listener sentuh di #app ikut aktif.
  if (canvasEl.parentElement !== appEl) (appEl || document.body).appendChild(canvasEl);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2E3A4F');
  scene.fog = new THREE.Fog('#2E3A4F', 22, 60);

  const camera = new THREE.PerspectiveCamera(
    58,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  camera.position.set(0, 9, 14);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  // Ground low-poly: plane dengan segmen + flatShading
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80, 16, 16),
    new THREE.MeshLambertMaterial({ color: '#C8A97E', flatShading: true })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Cahaya: ambient hangat + matahari senja dari samping
  scene.add(new THREE.AmbientLight('#E8B04B', 0.7));
  const sun = new THREE.DirectionalLight('#F4EDE0', 1.2);
  sun.position.set(12, 20, 8);
  scene.add(sun);

  addProps(scene);

  const clock = new THREE.Clock();
  function start() {
    clock.start();
  }

  return { scene, camera, renderer, clock, start };
}

// Dekorasi low-poly: gedung & pohon di tepi kota (area main ±15)
function addProps(scene) {
  const brick = new THREE.MeshLambertMaterial({ color: '#A65D45', flatShading: true });
  const paper = new THREE.MeshLambertMaterial({ color: '#F4EDE0', flatShading: true });
  const earth = new THREE.MeshLambertMaterial({ color: '#7A6E5D', flatShading: true });
  const leaf = new THREE.MeshLambertMaterial({ color: '#4F7A3E', flatShading: true });

  const buildings = [
    [-11, -12, 4, 6, 4],
    [11, -12, 5, 4, 4],
    [13, 1, 3, 5, 3],
    [-13, 0, 3, 4, 5],
  ];
  for (const [x, z, w, h, d] of buildings) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brick);
    b.position.set(x, h / 2, z);
    scene.add(b);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.8, h * 0.4, 4),
      earth
    );
    roof.position.set(x, h + h * 0.2, z);
    roof.rotation.y = Math.PI / 4;
    scene.add(roof);
  }

  const trees = [
    [-9, 10], [9, 11], [-14, -6], [14, -7], [3, -13], [-3, 13],
  ];
  for (const [x, z] of trees) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.4, 5), earth);
    trunk.position.set(x, 0.7, z);
    scene.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2, 6), leaf);
    crown.position.set(x, 2.4, z);
    scene.add(crown);
  }

  // Patok tengah alun-alun sebagai patokan visual
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.3, 8), paper);
  plaza.position.set(0, 0.15, 0);
  scene.add(plaza);
}
