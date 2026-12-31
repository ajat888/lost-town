import * as THREE from 'three';

export function createScene(canvasId, appEl) {
  const canvasEl = document.getElementById(canvasId);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2E3A4F');
  scene.fog = new THREE.Fog('#2E3A4F', 15, 50);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 8, 14);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshLambertMaterial({ color: '#C8A97E' })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const ambient = new THREE.AmbientLight('#E8B04B', 0.6);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight('#F4EDE0', 0.8);
  sun.position.set(10, 20, 10);
  scene.add(sun);

  const clock = new THREE.Clock();
  function start() {}

  return { scene, camera, renderer, clock, start };
}