// Langit senja (dome gradien) + siluet kota dan pepohonan di kejauhan agar horizon tidak kosong.
import * as THREE from 'three';

export const HORIZON = '#E9A46A';
const ZENITH = '#1B2A44';

export function addSky(scene) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(ZENITH) },
      horizon: { value: new THREE.Color(HORIZON) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top;
      uniform vec3 horizon;
      varying vec3 vDir;
      void main() {
        float t = smoothstep(0.0, 0.55, vDir.y);
        gl_FragColor = vec4(mix(horizon, top, t), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 24, 16), mat);
  dome.renderOrder = -1;
  scene.add(dome);
}

// Silhouette kota & pohon dari kanvas transparan, dipasang di silinder mengelilingi area main.
function drawSilhouette() {
  const W = 2048;
  const H = 256;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#231F36';
  for (let i = 0, x = 0; x < W; i++) {
    const w = 48 + ((i * 53) % 52);
    const h = 60 + ((i * 97) % 110);
    g.fillRect(x, H - h, w, h);
    x += w + 4 + ((i * 17) % 10);
  }
  g.fillStyle = '#17302A';
  for (let i = 0, x = 20; x < W; i++) {
    const r = 26 + ((i * 29) % 22);
    g.beginPath();
    g.arc(x, H - r * 0.9, r, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x - 4, H - r * 0.9, 8, r * 0.9);
    x += r * 1.6 + ((i * 13) % 20);
  }
  return cv;
}

export function addBackdrop(scene) {
  const tex = new THREE.CanvasTexture(drawSilhouette());
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 26, 72, 1, true), mat);
  ring.position.y = 13;
  scene.add(ring);
}
