# Lost Town — PRD

## 1. Ringkasan
Game web edukasi bahasa Inggris bertema "Kota Hilang": kota low-poly 3D
yang penduduknya kehilangan kata-kata Inggris. Player menjelajah lokasi,
memulihkan kosakata lewat mini-game kontekstual.

- Target device: HP Android mid-low (2–4 GB RAM), browser mobile.
- Target performa: 60fps.
- Target bundle awal: **< 500 KB gzip** (di luar aset).
- Tema visual: low-poly, warna senja, neo-brutal ringan.

## 2. Batasan & Workflow (WAJIB DIIKUTI)
- Development 100% dari HP.
- Editor: **Acode**. Git push: **Termux** (tanpa install tool apa pun).
- Build & install dependensi: **GitHub Actions** (bukan di Termux).
- Deploy: **Vercel** (auto-deploy dari repo, tanpa CLI).
- **Maks 500 baris per file.** 1 file = 1 tanggung jawab. Data di JSON.
- **UI anti-AI-slop** (lihat §6).

## 3. Stack
- Vite + vanilla JavaScript (ESM)
- Three.js (3D low-poly)
- CSS custom properties (tanpa framework)
- localStorage untuk progres (tanpa backend dulu)
- Howler.js (opsional, untuk SFX)

Migrasi ke Rust WASM: JANGAN sekarang. Arsitektur disiapkan hybrid
(renderer di JS, logika bisa dipindah ke WASM nanti).

## 4. Struktur Folder
~~~text
lost-town/
├── .github/workflows/deploy.yml
├── PRD.md
├── index.html
├── package.json
├── vite.config.js
├── public/assets/
└── src/
    ├── main.js               (DONE)
    ├── game/
    │   ├── scene.js          (TODO)
    │   ├── player.js         (TODO)
    │   ├── locations.js      (TODO)
    │   ├── progress.js       (TODO)
    │   ├── spaced-rep.js     (TODO)
    │   └── minigames/
    │       ├── match.js      (TODO)
    │       ├── sentence.js   (TODO)
    │       ├── listen.js     (TODO)
    │       ├── speak.js      (TODO)
    │       └── fill.js       (TODO)
    ├── ui/
    │   ├── theme.css         (DONE)
    │   ├── hud.js            (TODO)
    │   └── dialog.js         (TODO)
    └── data/vocab/
        └── market.json       (TODO)
~~~

## 5. Desain Game

### 5.1 Lokasi & Topik
| Lokasi     | Topik            | Mini-game        | Kosakata |
|------------|------------------|------------------|----------|
| Pasar      | Food & shopping  | match (kartu)    | 20       |
| Stasiun    | Transport & arah | sentence (susun) | 20       |
| Perpus     | Verbs            | fill (isian)     | 20       |
| Taman      | Nature & weather | listen (audio)   | 20       |
| Balai Kota | Daily phrases    | speak (rekam)    | 15       |

### 5.2 Loop per lokasi
NPC ngajak ngobrol → kosakata baru muncul kontekstual → mini-game →
review terjadwal (1/3/7 hari, spaced repetition) → buka lokasi berikut.

### 5.3 Prinsip belajar (harus ada di implementasi)
- Spaced repetition: antrian review berbasis tanggal.
- Active recall: selipkan isian/susun kata, bukan cuma pilihan ganda.
- Interleaving: campur topik lama & baru dalam satu sesi.
- Feedback instan: jawaban salah → tampilkan alasan/koreksi.
- Streak harian + XP + unlock lokasi.

### 5.4 Skema data vocab (contoh market.json)
~~~json
{
  "id": "market",
  "words": [
    { "en": "apple", "id": "apel", "example": "I buy an apple." }
  ]
}
~~~
Field wajib: en, id, example. Opsional: audio, image.

### 5.5 Progres (localStorage)
~~~js
{
  xp: 0,
  level: 1,
  streak: 0,
  lastPlay: null,
  unlocked: ["market"],
  reviewQueue: [{ word: "apple", dueAt: 1700000000000 }]
}
~~~

## 6. Aturan UI Anti-AI-Slop (HARUS DIPATUHI)
- Palet: hanya dari token `theme.css`. Dilarang gradient ungu-biru.
- Font: Fraunces (display) + IBM Plex Mono (body). Jangan Inter.
- Dilarang: glassmorphism, backdrop-blur, emoji sebagai ikon, soft shadow.
- Border 2px solid --c-ink, shadow offset keras 4px 4px 0.
- Semua sudut 8px (seragam), jangan campur 0px/rounded.
- Satu aksen CTA (--c-dusk). Sisanya netral.
- Ikon = SVG garis tebal atau sprite.
- Grain overlay opacity 5% sudah ada di #grain.

## 7. Status Saat Ini
- [x] index.html — #app, #scene, #grain, module main.js, fonts
- [x] src/main.js — bootstrap, loop, dispatch minigame (+ error handling import dinamis)
- [x] src/game/scene.js — render PCFSoft + pixelRatio 2, cahaya dusk (dir shadow/ambient/hemi), FogExp2, langit gradien CSS, ground CanvasTexture prosedural + jalan setapak, 6 rumah prisma, 6 pohon, batu, 2 lampu
- [x] src/game/player.js — avatar low-poly (badan/kepala/kaki/lengan) + bob jalan, kamera eye-level (0,3.5,7) FOV 45, marker pedestal+pilar+bendera animasi idle, kontrol sentuh/keyboard
- [x] src/game/locations.js — 4 lokasi + posisi + warna marker
- [x] src/game/progress.js — load/save localStorage
- [x] src/ui/hud.js — chip judul + XP bar tipis (kiri), level+streak ikon SVG (kanan), prompt pill bawah
- [x] src/ui/theme.css — token warna, font, gradien senja #app, komponen HUD/dialog/kartu
- [x] src/game/minigames/*.js — stub run(ctx, loc) valid (isi menyusul)
- [ ] src/game/spaced-rep.js — logika jadwal review
- [ ] src/ui/dialog.js — dialog NPC
- [ ] src/data/vocab/market.json — isi kosakata

### 7.1 Elemen HTML wajib di index.html
main.js dan theme.css mengandalkan ketiga elemen ini:
~~~html
<div id="app"></div>
<canvas id="scene"></canvas>
<div id="grain"></div>
~~~

### 7.2 Kontrak modul (dipakai main.js)
- createScene(canvas, app) → { scene, camera, renderer, clock, start }
- createPlayer({ scene, camera, app }) →
  { update(dt), addMarker(loc), nearestMarker(markers, r),
    consumeInteract(), setLocked(bool) }
- addMarker(loc) mengembalikan { data: loc, mesh } — data.name
  dipakai HUD untuk prompt.
- createHud({ app, progress }) → { setPrompt(str|null) }
  (setPrompt(null) = sembunyikan prompt)
- loadProgress() → progressObj
- saveProgress(progress) → void
- LOCATIONS (array) — tiap item:
  { id, name, minigame, position: { x, z }, color? (token theme.css), story? }
- Tiap minigame: export function run(ctx, loc) dengan
  ctx = { scene, camera, player, hud, progress }.

## 8. Next Steps (urutan)
1. vite.config.js + index.html + package.json (deps: three, vite)
2. .github/workflows/deploy.yml — build & deploy Vercel
3. game/scene.js — kamera, cahaya, ground low-poly, fog ringan
4. game/player.js — joystick virtual + kamera follow + marker
5. ui/hud.js, game/progress.js, game/locations.js
6. data/vocab/market.json + minigames/match.js
7. Uji loop Pasar. Kalau enak, lanjut lokasi lain.

## 9. Konvensi Kode
- ESM (import/export), tanpa default export untuk modul game.
- Tidak ada console.log di commit final.
- Komentar singkat bahasa Indonesia untuk logika non-obvious.
- Nama variabel bahasa Inggris, teks UI bahasa Indonesia/Inggris.
-
- ## 10. Aturan Update PRD
- Setiap AI wajib memperbarui §7 (ubah TODO → DONE) setiap selesai mengerjakan file.
- Setiap jawaban AI yang menyelesaikan tugas harus menyertakan blok `UPDATE PRD` (hanya bagian §7) agar user tinggal copy-paste.
- Jika ada perubahan kontrak modul, wajib update §7.2.