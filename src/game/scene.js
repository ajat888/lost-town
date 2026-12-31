import * as THREE from 'three';

// Token palet (cermin theme.css) — semua warna 3D dari sini.
const C = {
  earth: '#C8A97E',
  brick: '#A65D45',
  sky: '#2E3A4F',
  dusk: '#E8B04B',
  ink: '#1A1410',
  paper: '#F4EDE0',
  muted: '#7A6E5D',
  danger: '#B5442E',
  ok: '#4F7A3E',
};

const mat = (color, extra = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

// Variasi tone 6 sisi kotak low-poly: sisi terang/gelap manual.
function boxMats(base, dark, light) {
  const side = [dark, dark, light, dark, base, dark].map((c) => mat(c));
  return side;
}

function shade(hex, to, t) {
  return new THREE.Color(hex).lerp(new THREE.Color(to), t).getHexString();
}

export function createScene(canvas, appEl) {
  let canvasEl = typeof canvas === 'string' ? document.getElementById(canvas) : canvas;
  if (!canvasEl) {
    canvasEl = document.createElement('canvas');
    canvasEl.id = 'scene';
  }
  if (canvasEl.parentElement !== appEl) (appEl || document.body).appendChild(canvasEl);

  const scene = new THREE.Scene();
  // Latar transparan → gradien senja CSS (#app) tampil di belakang canvas.
  scene.background = null;
  scene.fog = new THREE.FogExp2(C.dusk, 0.014);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    140
  );
  camera.position.set(0, 3.5, 7);
  camera.lookAt(0, 1.1, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    alpha: true,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // === Cahaya ===
  scene.add(new THREE.AmbientLight(C.paper, 0.22));
  scene.add(new THREE.HemisphereLight(C.dusk, C.sky, 0.55));

  const sun = new THREE.DirectionalLight(C.dusk, 2.0);
  sun.position.set(14, 18, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 70;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  scene.add(sun.target);

  buildGround(scene);
  addProps(scene);

  const clock = new THREE.Clock();
  function start() {
    clock.start();
  }

  return { scene, camera, renderer, clock, start };
}

// === Tanah: CanvasTexture prosedural (tanah berbintik), repeat ===
function groundTexture() {
  const size = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.fillStyle = C.earth;
  g.fillRect(0, 0, size, size);

  // PRNG deterministik supaya pola sama tiap load.
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Bercak tanah gelap/terang
  const tones = [shade(C.earth, C.muted, 0.35), shade(C.earth, C.paper, 0.35), C.muted];
  for (let i = 0; i < 900; i++) {
    g.globalAlpha = 0.12 + rnd() * 0.18;
    g.fillStyle = tones[Math.floor(rnd() * tones.length)];
    const s = 2 + rnd() * 7;
    g.fillRect(rnd() * size, rnd() * size, s, s * (0.6 + rnd()));
  }
  // Kerikil
  g.globalAlpha = 0.55;
  for (let i = 0; i < 60; i++) {
    g.fillStyle = rnd() > 0.5 ? C.muted : shade(C.earth, C.ink, 0.25);
    const s = 1.5 + rnd() * 2.5;
    g.fillRect(rnd() * size, rnd() * size, s, s);
  }
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildGround(scene) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90, 28, 28),
    new THREE.MeshLambertMaterial({
      map: groundTexture(),
      flatShading: true,
      color: '#FFFFFF',
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Jalur setapak: pita tipis dari alun-alun ke tiap lokasi.
  const pathMat = mat(shade(C.earth, C.paper, 0.4));
  const paths = [
    [0, 0, 0, 6],
    [0, 0, -6, -6],
    [0, 0, 6, -4],
    [0, 0, -5, 4],
  ];
  for (const [x1, z1, x2, z2] of paths) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.3, len + 1.3), pathMat);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = Math.atan2(dx, dz);
    strip.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
    strip.receiveShadow = true;
    scene.add(strip);
  }

  // Alun-alun tengah (batu)
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.8, 0.12, 8),
    mat(C.muted)
  );
  plaza.position.set(0, 0.06, 0);
  plaza.castShadow = true;
  plaza.receiveShadow = true;
  scene.add(plaza);
}

// === Rumah low-poly: kubus + atap prisma ===
function prismGeometry(w, h, d) {
  const x = w / 2;
  const z = d / 2;
  const P = [
    // depan (z+)
    -x, 0, z, x, 0, z, 0, h, z,
    // belakang (z-)
    x, 0, -z, -x, 0, -z, 0, h, -z,
    // sisi kiri
    -x, 0, -z, -x, 0, z, 0, h, z,
    -x, 0, -z, 0, h, z, 0, h, -z,
    // sisi kanan
    x, 0, z, x, 0, -z, 0, h, -z,
    x, 0, z, 0, h, -z, 0, h, z,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.computeVertexNormals();
  return geo;
}

function addHouse(scene, x, z, w, h, d, rotY, wallTone, roofTone) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    boxMats(wallTone, shade(wallTone, C.ink, 0.22), shade(wallTone, C.paper, 0.18))
  );
  wall.position.y = h / 2;
  g.add(wall);

  const roofH = h * 0.55;
  const roof = new THREE.Mesh(
    prismGeometry(w * 1.12, roofH, d * 1.12),
    mat(roofTone)
  );
  roof.position.y = h;
  g.add(roof);

  // Pintu + jendela kecil (bidang tipis di muka depan)
  const dark = mat(shade(C.muted, C.ink, 0.45));
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.85), dark);
  door.position.set(-w * 0.18, 0.43, d / 2 + 0.011);
  g.add(door);
  const winMat = mat(C.dusk, { emissive: C.dusk, emissiveIntensity: 0.35 });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), winMat);
  win.position.set(w * 0.2, h * 0.62, d / 2 + 0.011);
  g.add(win);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  scene.add(g);
}

// === Pohon: 2 lapis kerucut + batang ===
function addTree(scene, x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 1.3 * s, 5),
    mat(shade(C.muted, C.ink, 0.2))
  );
  trunk.position.y = 0.65 * s;
  g.add(trunk);

  const leafDark = shade(C.ok, C.ink, 0.25);
  const leafLight = shade(C.ok, C.earth, 0.25);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.95 * s, 1.5 * s, 6), mat(leafDark));
  c1.position.y = 1.6 * s;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.68 * s, 1.25 * s, 6), mat(leafLight));
  c2.position.y = 2.45 * s;
  g.add(c2);

  g.position.set(x, 0, z);
  g.rotation.y = x * 0.7;
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  scene.add(g);
}

function addRock(scene, x, z, s) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(s, 0),
    mat(shade(C.muted, C.earth, 0.3))
  );
  rock.position.set(x, s * 0.45, z);
  rock.rotation.set(x, z, s);
  rock.castShadow = true;
  rock.receiveShadow = true;
  scene.add(rock);
}

function addLamp(scene, x, z) {
  const g = new THREE.Group();
  const iron = mat(shade(C.ink, C.muted, 0.35));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 6), iron);
  pole.position.y = 1.7;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.1), iron);
  arm.position.set(0.3, 3.35, 0);
  g.add(arm);
  const bulb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.2, 0),
    new THREE.MeshBasicMaterial({ color: C.dusk })
  );
  bulb.position.set(0.62, 3.2, 0);
  g.add(bulb);
  const glow = new THREE.PointLight(C.dusk, 8, 9, 2);
  glow.position.set(0.62, 3.1, 0);
  g.add(glow);

  g.position.set(x, 0, z);
  g.traverse((o) => {
    if (o.isMesh && o !== bulb) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  scene.add(g);
}

// Dekorasi kota di tepi area main (±15); hindari posisi marker lokasi.
function addProps(scene) {
  const walls = [C.brick, shade(C.brick, C.muted, 0.4), shade(C.paper, C.earth, 0.45)];
  const roofs = [shade(C.brick, C.ink, 0.3), C.muted, shade(C.brick, C.earth, 0.3)];
  const houses = [
    [-11.5, -10.5, 4.2, 2.8, 3.6, 0.15],
    [11.5, -10.8, 4.8, 3.4, 3.8, -0.2],
    [12.5, 1.5, 3.4, 2.6, 3.4, -Math.PI / 2 + 0.1],
    [-12.5, 1.0, 3.6, 2.4, 3.8, Math.PI / 2 - 0.15],
    [11.0, 9.5, 4.0, 3.0, 3.4, Math.PI + 0.2],
    [-10.5, 10.5, 3.8, 2.6, 3.2, -0.3],
  ];
  houses.forEach(([x, z, w, h, d, r], i) =>
    addHouse(scene, x, z, w, h, d, r, walls[i % walls.length], roofs[i % roofs.length])
  );

  const trees = [
    [-9, 12.5, 1.1],
    [9.5, 12, 0.95],
    [-14, -6, 1.2],
    [14, -7, 1.0],
    [3, -13, 1.15],
    [-4.5, -12, 0.9],
  ];
  for (const [x, z, s] of trees) addTree(scene, x, z, s);

  const rocks = [
    [4.5, 3.2, 0.35],
    [-2.5, 8.2, 0.28],
    [8, 4.5, 0.42],
    [-8, -2.5, 0.3],
    [2.5, -8, 0.36],
  ];
  for (const [x, z, s] of rocks) addRock(scene, x, z, s);

  addLamp(scene, 2.8, 2.6);
  addLamp(scene, -3.2, -2.4);
}
