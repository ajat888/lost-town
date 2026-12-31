// Tekstur prosedural (CanvasTexture) dibuat sekali. Deterministik, tanpa aset eksternal.
import * as THREE from 'three';

const SIZE = 256;
let seed = 1;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

function canvas(seedValue) {
  seed = seedValue;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  return { c, g: c.getContext('2d') };
}

function toTexture(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Batu bulat berjejer (jalan & alun-alun).
function cobble() {
  const { c, g } = canvas(11);
  g.fillStyle = '#3F3A31';
  g.fillRect(0, 0, SIZE, SIZE);
  const tones = ['#8C8273', '#7A7062', '#9A8F7C', '#6E665A'];
  // Lebih sedikit & lebih besar agar alun-alun tidak tampak berisik dari kamera.
  for (let i = 0; i < 80; i++) {
    const x = rnd() * SIZE;
    const y = rnd() * SIZE;
    const r = 13 + rnd() * 6;
    g.fillStyle = pick(tones);
    g.beginPath();
    g.ellipse(x, y, r, r * 0.72, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 0.1;
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.22, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  return toTexture(c, 14);
}

// Tanah berbintik.
function dirt() {
  const { c, g } = canvas(23);
  g.fillStyle = '#B08D5E';
  g.fillRect(0, 0, SIZE, SIZE);
  const tones = ['#9C7B4F', '#C4A373', '#8A6A42', '#A88A5C'];
  for (let i = 0; i < 900; i++) {
    g.globalAlpha = 0.2 + rnd() * 0.3;
    g.fillStyle = pick(tones);
    const s = 1 + rnd() * 4;
    g.fillRect(rnd() * SIZE, rnd() * SIZE, s, s * (0.6 + rnd() * 0.6));
  }
  g.globalAlpha = 1;
  return toTexture(c, 10);
}

// Papan kayu dengan serat.
function planks() {
  const { c, g } = canvas(31);
  const boards = 8;
  const h = SIZE / boards;
  for (let i = 0; i < boards; i++) {
    g.fillStyle = pick(['#8A5E3C', '#7A5232', '#93663F']);
    g.fillRect(0, i * h, SIZE, h);
    g.globalAlpha = 0.18;
    g.fillStyle = '#2A1A0E';
    for (let k = 0; k < 6; k++) g.fillRect(rnd() * SIZE, i * h + rnd() * h, 40 + rnd() * 90, 1);
    g.globalAlpha = 1;
    g.fillStyle = '#2A1A0E';
    g.fillRect(0, i * h, SIZE, 2);
  }
  return toTexture(c, 1);
}

// Bata merah dengan nat.
function brick() {
  const { c, g } = canvas(41);
  g.fillStyle = '#B9AE9A';
  g.fillRect(0, 0, SIZE, SIZE);
  const rows = 16;
  const cols = 6;
  const rh = SIZE / rows;
  const bw = SIZE / cols;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? bw / 2 : 0;
    for (let k = -1; k <= cols; k++) {
      g.fillStyle = pick(['#9A4F3A', '#A65D45', '#8E4330', '#B06A4C']);
      g.fillRect(k * bw + off + 2, r * rh + 2, bw - 4, rh - 4);
    }
  }
  return toTexture(c, 1);
}

// Plester krem dengan noda.
function plaster() {
  const { c, g } = canvas(53);
  g.fillStyle = '#E7DCC5';
  g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 120; i++) {
    g.globalAlpha = 0.05 + rnd() * 0.07;
    g.fillStyle = pick(['#C8B99A', '#F5EEDD', '#B7A685']);
    g.beginPath();
    g.arc(rnd() * SIZE, rnd() * SIZE, 4 + rnd() * 18, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  return toTexture(c, 1);
}

// Terpal bergaris (tenda lapak).
function awning() {
  const { c, g } = canvas(61);
  const n = 8;
  const w = SIZE / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? '#A65D45' : '#F4EDE0';
    g.fillRect(i * w, 0, w, SIZE);
  }
  g.globalAlpha = 0.12;
  g.fillStyle = '#000000';
  for (let y = 0; y < SIZE; y += 18) g.fillRect(0, y, SIZE, 2);
  g.globalAlpha = 1;
  return toTexture(c, 1);
}

// Genteng: baris lengkung bergeser.
function roof() {
  const { c, g } = canvas(71);
  g.fillStyle = '#5E2E20';
  g.fillRect(0, 0, SIZE, SIZE);
  const rows = 9;
  const rh = SIZE / rows;
  const tw = SIZE / 8;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? tw / 2 : 0;
    for (let k = -1; k <= 8; k++) {
      const x = k * tw + off;
      const y = r * rh;
      g.fillStyle = pick(['#8B4A34', '#7A3E2C', '#9A5A3E']);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + tw, y);
      g.lineTo(x + tw, y + rh * 0.6);
      g.quadraticCurveTo(x + tw / 2, y + rh * 1.2, x, y + rh * 0.6);
      g.closePath();
      g.fill();
    }
  }
  return toTexture(c, 1);
}

let cache = null;

export function getTextures() {
  if (!cache) {
    cache = {
      cobble: cobble(),
      dirt: dirt(),
      planks: planks(),
      brick: brick(),
      plaster: plaster(),
      awning: awning(),
      roof: roof(),
    };
  }
  return cache;
}
