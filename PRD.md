# Lost Town — PRD

## 1. Ringkasan
Game web edukasi bahasa Inggris bertema "Kota Hilang": kota low-poly 3D
yang penduduknya kehilangan kata-kata Inggris. Player menjelajah lokasi,
memulihkan kosakata lewat mini-game kontekstual.

- Target device: HP Android mid-low (2–4 GB RAM), browser mobile.
- Target performa: 60fps.
- Target bundle awal: **< 500 KB gzip** (di luar aset).
- Tema visual: stylized semi-realistic ala Mobile Legends / PUBG Mobile, warna senja, HUD gelap bersudut terpotong.

## 2. Batasan & Workflow (WAJIB DIIKUTI)
- Development 100% dari HP.
- Editor: **Acode**. Git push: **Termux** (tanpa install tool apa pun).
- Build & install dependensi: **GitHub Actions** (bukan di Termux).
- Deploy: **Vercel** (auto-deploy dari repo, tanpa CLI).
- **Maks 500 baris per file.** 1 file = 1 tanggung jawab. Data di JSON.
- **Visual & HUD mobile game** (lihat §6).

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

## 6. Aturan Visual & HUD Mobile Game (HARUS DIPATUHI)
- Referensi: Mobile Legends, PUBG Mobile, Wild Rift. Gaya stylized semi-realistic, bukan kotak low-poly.
- Font: Rajdhani (display & angka; fallback Barlow Condensed) + Chakra Petch (body). Diimpor di index.html.
- Palet HUD: panel gelap translucent rgba(10,14,20,0.75–0.85), aksen emas #F5C451 dan cyan #38BDF8, teks #F8FAFC, border metalik tipis (gradient steel). Semua token di theme.css.
- Bentuk panel: sudut terpotong (clip-path polygon/notch), bukan kotak bulat polos. Boleh glow halus dan gradient metalik tipis.
- Tombol aksi dan joystick boleh bulat (ring + knob metalik).
- DILARANG: emoji sebagai ikon, glassmorphism, backdrop-blur berat, soft shadow besar. Ikon = SVG garis tebal (stroke-width ≥ 2.5).
- Kamera: third-person over-shoulder / follow ala PUBG. Jarak ~5.6, tinggi ~3, lookAt sedikit di atas kepala, FOV 55, interpolasi halus.
- Render: ACESFilmic, sRGB, exposure 1.1, PCFSoft shadow 2048. Lighting 3 titik: matahari hangat #FFD29D (berbayangan), hemisphere langit #4A6FA5 / tanah #8A6A48, rim dingin #7FB3FF intensitas rendah.
- Tekstur: prosedural CanvasTexture (cobble, tanah, papan, bata, plester, terpal, genteng). Material MeshStandardMaterial dengan roughness bervariasi. Tidak ada noise buram.
- Post-processing berat dilarang. Vignette dan grain 5% boleh lewat CSS overlay.

## 7. Status Saat Ini
- [x] index.html — #app, #scene, #vignette, #grain; font Rajdhani + Chakra Petch
- [x] src/main.js — bootstrap, loop, zona aktif (hud.setZone), prompt + tombol interaksi, dispatch minigame (`run(ctx, loc)`), error handling import dinamis + promptBlock
- [x] src/game/scene.js — renderer ACES + sRGB + PCFSoft 2048, 3 titik cahaya, fog senja, tanah dirt, jalur, alun-alun cobble
- [x] src/game/materials.js — cache MeshStandardMaterial per kunci
- [x] src/game/textures.js — tekstur prosedural: cobble, dirt, planks, brick, plaster, awning, roof
- [x] src/game/skyline.js — dome gradien senja (shader) + siluet kota & pepohonan di kejauhan
- [x] src/game/props.js — rumah bata/plester beratap genteng, pohon berlapis, batu bergerigi, tiang lampu emisif
- [x] src/game/stalls.js — lapak pasar bertenda, gerobak, peti, tong
- [x] src/game/avatar.js — humanoid stylized: jaket bata, aksen cyan & emas, tas, pivot sendi
- [x] src/game/marker.js — pedestal, cincin emisif berdenyut, pilar, bendera, ikon melayang
- [x] src/game/player.js — animasi jalan (sin wave), bob, idle breathing, hadap arah gerak, kamera over-shoulder, batas ±15, keyboard WASD
- [x] src/game/controls.js — joystick dinamis (muncul di titik sentuh), tombol aksi bulat dengan ring saat dekat marker
- [x] src/game/progress.js — load/save localStorage, addXp (level tiap 100 XP), touchStreak harian, markVisited, setFlag
- [x] src/game/spaced-rep.js — addToQueue(word, benar) + getDueWords(now), jadwal 1/3/7 hari
- [x] src/game/locations.js — 4 lokasi + posisi + warna marker
- [x] src/ui/hud.js — profil + bar XP (kiri), level + streak (kanan), zona aktif (tengah), prompt
- [x] src/ui/dialog.js — NPC dialog (tidak diubah; tampilan dari theme.css)
- [x] src/ui/theme.css — token HUD gelap, panel bersudut terpotong, tombol emas, joystick, tombol aksi
- [x] src/data/vocab/market.json — 20 kosakata food & shopping
- [x] src/game/minigames/match.js — 6–8 kata acak, 2 kolom, state correct/wrong + koreksi, skor → XP, reviewQueue, simpan progress
- [x] src/game/minigames/pasar.js — dialog NPC → match (vertical slice Pasar)
- [ ] src/game/minigames/{rumah,sumur,gereja,sentence,listen,speak,fill}.js — stub (isi menyusul)
- [ ] Sprint: belum diimplementasi (tombol aksi = interaksi saja)

### 7.1 Elemen HTML wajib di index.html
main.js dan theme.css mengandalkan ketiga elemen ini:
~~~html
<div id="app"></div>
<canvas id="scene"></canvas>
<div id="grain"></div>
~~~
Elemen `#vignette` tambahan (overlay CSS, pointer-events none).

### 7.2 Kontrak modul (dipakai main.js)
- createScene(canvas, app) → { scene, camera, renderer, clock, start }
- createPlayer({ scene, camera, app }) →
  { mesh, update(dt), addMarker(loc), nearestMarker(markers, r),
    consumeInteract(), setNear(near|null), setLocked(bool) }
- addMarker(loc) mengembalikan { data: loc, mesh } — data.name dipakai HUD untuk prompt.
- createHud({ app, progress }) → { setPrompt(str|null), hidePrompt(), updateProgress(), setZone(str|null) }
  (setZone = nama zona di tengah atas; "Kota Hilang" jika tidak ada marker dalam radius 9)
- createTouchControls(app) (internal controls.js) → { joy: {active,dx,dy}, pressInteract(), consumeInteract(), setNear(), setLocked() }
- loadProgress() → progressObj
- saveProgress(progress) → void
- addXp(progress, points) → level baru (level = floor(xp / 100) + 1)
- touchStreak(progress, now?) → streak harian
- addToQueue(progress, word, correct?, now?) → { word, box, dueAt }
  (modul murni; pemanggil yang saveProgress)
- getDueWords(progress, now?) → string[]
- LOCATIONS (array) — tiap item: { id, name, minigame, position: { x, z }, color? (token theme.css), story? }
- Tiap minigame: export function run(ctx, loc) dengan ctx = { scene, camera, player, hud, progress }; resolve() saat ditutup.
- createDialog({ app, name, text, words?, button?, onClose }) → { el, close }; words = [{ en, id, example? }] (opsional, tampil sebagai daftar).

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