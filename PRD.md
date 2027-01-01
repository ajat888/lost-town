# Lost Town — PRD (Revisi: Membangun Kota)

Versi gabungan: PRD lama + revisi total yang sudah disetujui user.
Bagian yang berubah: §1, §4, §5, §7, §8. Bagian lain tetap berlaku.

## 1. Ringkasan
Game web edukasi bahasa Inggris bertema membangun kota (gaya SimCity BuildIt).
Pemain membangun dan mengembangkan kota di grid 3D low-poly, kamera miring dari
atas. Bangunan memproduksi koin dan populasi lewat timer. Kosakata Inggris
dipelajari lewat kuis singkat yang mempercepat pembangunan dan produksi. Tidak
ada eksplorasi karakter di tahap ini.

- Target device: HP Android mid-low (2–4 GB RAM), browser mobile.
- Target performa: 60fps di HP target. Batas awal: ≤ 100 draw call per frame. Pengukuran dilakukan user di HP, bukan oleh agent.
- Target bundle awal: **< 500 KB gzip** (di luar aset).
- Tema visual: stylized semi-realistic, warna senja, HUD gelap bersudut terpotong (§6).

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
- GLTFLoader + meshopt/Draco untuk model; KTX2/WebP untuk tekstur (§6.1–6.2)

Migrasi ke Rust WASM: JANGAN sekarang. Arsitektur disiapkan hybrid
(renderer di JS, logika bisa dipindah ke WASM nanti).

## 4. Struktur Folder (revisi)
~~~text
lost-town/
├── .github/workflows/deploy.yml
├── PRD.md
├── index.html
├── package.json
├── vite.config.js
├── public/assets/
└── src/
    ├── main.js                (DONE, perlu adaptasi ke grid)
    ├── game/
    │   ├── scene.js           (DONE, dipakai untuk kota)
    │   ├── grid.js            (TODO) grid 12x12, pilih & taruh tile
    │   ├── buildings.js       (TODO) spawn mesh bangunan dari data, timer, produksi
    │   ├── economy.js         (TODO) koin & populasi per detik, unlock
    │   ├── quiz.js            (TODO) kuis percepatan: pilih soal, nilai, pangkas timer
    │   ├── progress.js        (DONE, perlu field baru §5.6)
    │   ├── spaced-rep.js      (DONE)
    │   ├── materials.js, textures.js, skyline.js, props.js, stalls.js (DONE, dekorasi)
    │   └── (tidak dipakai di jalur utama, disimpan): player.js, controls.js,
    │       avatar.js, marker.js, locations.js, minigames/{rumah,sumur,gereja,sentence,listen,speak}.js
    ├── ui/
    │   ├── theme.css          (DONE)
    │   ├── hud.js             (DONE, perlu adaptasi: koin & populasi)
    │   ├── build-menu.js      (TODO) daftar bangunan, biaya, status terkunci
    │   ├── city-hud.js        (TODO) koin, populasi, level, streak
    │   └── dialog.js          (DONE)
    └── data/
        ├── buildings.json     (TODO) data bangunan & topik
        └── vocab/
            └── market.json    (DONE)
~~~

## 5. Desain Game (revisi)

### 5.1 Loop inti
Pilih bangunan dari menu → taruh di grid → bangunan dibangun (timer) → bangunan
selesai dan menghasilkan koin & populasi → kuis topik bangunan mempercepat timer
atau meningkatkan produksi → kumpulkan koin untuk membuka bangunan dan topik baru.

### 5.2 Grid
- Ukuran 12 x 12 tile, satu tile = 2 unit.
- Tap tile kosong untuk menaruh bangunan terpilih; tap bangunan untuk info & upgrade.
- Kamera top-down miring, bisa geser dan zoom (pinch) dengan batas.
- Oklusi tidak diperlukan karena tidak ada karakter yang dikejar kamera.

### 5.3 Bangunan (vertical slice: 3 jenis)
| Bangunan | Fungsi                       | Topik kosakata  | Biaya awal |
|----------|------------------------------|-----------------|------------|
| Rumah    | Populasi, pajak kecil        | Daily phrases   | 50 koin    |
| Pasar    | Koin per menit               | Food & shopping | 100 koin   |
| Sekolah  | Mempercepat semua kuis (+XP) | Verbs           | 150 koin   |

Nilai angka di atas adalah usulan awal dan bisa diubah di `buildings.json`.

### 5.4 Kuis percepatan
- Setiap bangunan yang sedang dibangun atau diupgrade punya timer.
- Kuis berisi 3 soal dari kosakata topik bangunan, minigame `match` atau `fill`.
- Setiap jawaban benar memangkas timer (detik per soal dari data).
- Jawaban salah: tampilkan koreksi (prinsip belajar §5.5 tetap berlaku).
- Kuis hanya bisa dimainkan satu kali per bangunan per siklus, agar tidak
  menjadi cara tercepat tanpa belajar.

### 5.5 Prinsip belajar (harus ada di implementasi)
- Spaced repetition: antrian review berbasis tanggal (1/3/7 hari).
- Active recall: selipkan isian/susun kata, bukan cuma pilihan ganda.
- Interleaving: campur topik lama & baru dalam satu sesi.
- Feedback instan: jawaban salah → tampilkan alasan/koreksi.
- Streak harian + XP + unlock bangunan.

### 5.6 Skema data vocab (contoh market.json)
~~~json
{
  "id": "market",
  "words": [
    { "en": "apple", "id": "apel", "example": "I buy an apple." }
  ]
}
~~~
Field wajib: en, id, example. Opsional: audio, image.

### 5.7 Progres (localStorage, revisi)
~~~js
{
  coins: 0,
  population: 0,
  xp: 0,
  level: 1,
  streak: 0,
  lastPlay: null,
  buildings: [{ id: "rumah-1", type: "rumah", x: 2, z: 3, doneAt: 1700000000000 }],
  unlocked: ["rumah", "pasar"],
  reviewQueue: [{ word: "apple", dueAt: 1700000000000 }],
  log: [],
  wordStats: {}
}
~~~

### 5.8 Metrik belajar
Tujuan game: pemain benar-benar mengingat kosakata Inggris, bukan hanya
menyelesaikan kuis atau bermain lama. Metrik di bawah dihitung dari log
jawaban lokal (tanpa backend). Semua angka target adalah usulan awal dan
bisa direvisi setelah data uji pertama.

**A. Retensi kosakata (metrik utama)**
- Definisi: proporsi jawaban benar pada review terjadwal (hari 1, 3, 7).
- Dihitung per kata, lalu dirata-rata per topik dan per pemain.
- Target awal: ≥ 70% untuk review hari 1, ≥ 60% untuk hari 7.

**B. Kemajuan kosakata**
- Kata "dikuasai" = benar 3 kali berturut-turut di review yang berbeda hari.
- Target: ≥ 60% kata topik yang sudah dipelajari mencapai status ini dalam 2 minggu.

**C. Transfer (bukan hanya hafalan)**
- Kuis menampilkan kata dalam kalimat `example` yang berbeda dari saat belajar,
  atau dalam kalimat baru yang dibuat dari pola kalimat yang sama.
- Definisi: akurasi pada soal transfer dibanding soal yang sama persis.
- Target awal: selisih ≤ 15 poin persentase (artinya kata benar-benar dipahami).

**D. Active recall**
- Porsi soal yang berbentuk isian atau susun kata (bukan pilihan ganda).
- Target: ≥ 50% soal kuis per minggu adalah active recall.

**E. Kualitas sesi**
- Akurasi per sesi dan tren 5 sesi terakhir (harus tidak turun).
- Jawaban terlalu cepat (< 1,5 detik untuk isian) dihitung sebagai tebakan
  dan tidak masuk metrik A dan B. Ini mencegah pemain menekan tombol asal
  untuk mempercepat bangunan.

**F. Kebiasaan (proxy, bukan tujuan)**
- Hari aktif per minggu dan retensi D1/D7. Dipakai untuk menilai apakah loop
  cukup menarik, bukan untuk menilai belajar.
- Target awal: D1 ≥ 40%, D7 ≥ 20%.

**G. Kata bermasalah**
- Kata dengan ≥ 3 jawaban salah dalam 7 hari masuk daftar "perlu latihan".
  Daftar ini ditampilkan di menu, dan kata tersebut diprioritaskan di kuis.

#### Log yang dibutuhkan (localStorage)
Setiap jawaban ditulis ke log (dibatasi 500 entri terakhir):
~~~js
{ t: 1700000000000, word: "apple", topic: "market", mode: "match|fill|sentence|listen|speak",
  type: "recall|transfer", correct: true, ms: 2300, guess: false }
~~~
Ringkasan per kata (`wordStats`) dihitung dari log dan disimpan untuk menghindari
scan ulang: { seen, correct, streakCorrect, lastSeen, mastered }.

## 6. Aturan Visual & HUD Mobile Game (HARUS DIPATUHI)
- Referensi: Mobile Legends, PUBG Mobile, Wild Rift. Gaya stylized semi-realistic, bukan kotak low-poly.
- Font: Rajdhani (display & angka; fallback Barlow Condensed) + Chakra Petch (body). Diimpor di index.html.
- Palet HUD: panel gelap translucent rgba(10,14,20,0.75–0.85), aksen emas #F5C451 dan cyan #38BDF8, teks #F8FAFC, border metalik tipis (gradient steel). Semua token di theme.css.
- Bentuk panel: sudut terpotong (clip-path polygon/notch), bukan kotak bulat polos. Boleh glow halus dan gradient metalik tipis.
- Tombol aksi dan joystick boleh bulat (ring + knob metalik).
- DILARANG: emoji sebagai ikon, glassmorphism, backdrop-blur berat, soft shadow besar. Ikon = SVG garis tebal (stroke-width ≥ 2.5).
- Kamera top-down miring untuk mode kota (§5.2). Kamera over-shoulder (jarak ~5.6, tinggi ~3, FOV 55) hanya untuk modul lama yang disimpan; spesifikasinya ada di PRD lama, tidak dipakai lagi di jalur utama.
- Render: ACESFilmic, sRGB, exposure 1.1, PCFSoft shadow 2048. Lighting 3 titik: matahari hangat #FFD29D (berbayangan), hemisphere langit #4A6FA5 / tanah #8A6A48, rim dingin #7FB3FF intensitas rendah.
- Tekstur dekorasi: prosedural CanvasTexture (cobble, tanah, papan, bata, plester, terpal, genteng). Tekstur bangunan dan karakter: PBR dari aset (§6.1). Tidak ada noise buram.
- Visual realistis: lihat §6.1–6.3. Angka budget di §6.2 wajib dipatuhi.

### 6.1 Target visual realistis (revisi)
Gaya tetap stylized semi-realistic, tetapi bangunan dan karakter naik ke level
detail yang lebih tinggi. Dekorasi (pohon, batu, lapak) tetap prosedural.

- Bangunan: model GLB modular (dinding, atap, jendela, pintu, trim, talang),
  tekstur PBR 1024 px (albedo, normal, roughness, AO baked), atlas gabungan.
  Lampu jendela emisif. Kaca reflektif sederhana memakai env map kecil.
- Karakter: model GLB ber-rig (± 20 tulang), animasi idle, jalan, lari,
  bicara, dan interaksi. Blend jalan-lari berdasarkan kecepatan. Transisi
  animasi ≤ 150 ms. Tidak ada kaki meluncur. Foot IK hanya di tier high.
- Pencahayaan: satu directional light berbayangan (shadow map 1024 di high,
  512 di low), hemisphere light, IBL dari HDR kecil (≤ 256 px, terkompresi).
  Lightmap baked untuk tanah dan jalan. Bloom ringan hanya untuk lampu emisif
  di tier high. Maks 2 PointLight.
- Tier visual: "high" dan "low". Default "low". Naik ke "high" jika
  navigator.deviceMemory ≥ 4 dan WebGL2 tersedia. Pemain bisa mengubah di
  pengaturan. Tier low tetap harus lolos §6.2.

### 6.2 Budget performa per frame (wajib)
| Item | High | Low |
|------|------|-----|
| Draw call | ≤ 100 | ≤ 100 |
| Triangle terlihat | ≤ 150.000 | ≤ 80.000 |
| Memori tekstur | ≤ 64 MB | ≤ 32 MB |
| Aset terkompresi per lokasi | ≤ 8 MB | ≤ 5 MB |
| Bundle kode (gzip) | < 500 KB | < 500 KB |

Aset GLB dan tekstur dimuat lazy dengan indikator progres. Tekstur memakai
KTX2 atau WebP. Model memakai meshopt atau Draco. Jika budget tidak terpenuhi,
turunkan tier atau kurangi detail. Jangan melanggar budget.

### 6.3 Kriteria visual "lebih realistis" (dicek di HP)
- Kontak bayangan jelas di kaki karakter dan dasar bangunan.
- Occlusion sudut (AO) terlihat di pertemuan dinding dan tanah.
- Material berbeda terbaca: kayu, bata, logam, kaca.
- Animasi karakter tidak meluncur dan transisi mulus.
- Perbandingan screenshot sebelum dan sesudah, diambil dari perangkat yang sama.

- Post-processing berat dilarang. Vignette dan grain 5% boleh lewat CSS overlay.

## 7. Status Saat Ini (revisi)
- [x] index.html — #app, #scene, #vignette, #grain; font Rajdhani + Chakra Petch
- [x] src/main.js — bootstrap, loop, zona aktif, prompt + tombol interaksi, dispatch minigame, error handling import dinamis + promptBlock (perlu adaptasi ke grid)
- [x] src/game/scene.js — renderer ACES + sRGB + PCFSoft 2048, 3 titik cahaya, fog senja, tanah, jalur, alun-alun cobble
- [x] src/game/materials.js — cache MeshStandardMaterial per kunci
- [x] src/game/textures.js — tekstur prosedural; cobble sudah disederhanakan (80 batu)
- [x] src/game/skyline.js — dome gradien senja + siluet kota & pepohonan di kejauhan (gelap, tanpa kabut)
- [x] src/game/props.js — rumah, pohon, batu, tiang lampu (dekorasi)
- [x] src/game/stalls.js — lapak pasar bertenda, gerobak, peti, tong
- [x] src/game/progress.js — load/save localStorage, addXp, touchStreak, markVisited, setFlag (perlu field baru §5.7)
- [x] src/game/spaced-rep.js — addToQueue + getDueWords, jadwal 1/3/7 hari
- [x] src/ui/hud.js — profil, bar XP, level + streak, zona, prompt (perlu adaptasi: koin & populasi)
- [x] src/ui/dialog.js — NPC dialog
- [x] src/ui/theme.css — token HUD gelap, panel bersudut terpotong, tombol emas
- [x] src/data/vocab/market.json — 20 kosakata food & shopping
- [x] src/game/minigames/match.js — 6–8 kata, 2 kolom, koreksi, skor → XP, reviewQueue
- [x] src/data/buildings.json — 3 bangunan (Rumah, Pasar, Sekolah), biaya & waktu usulan (belum diseimbangkan)
- [x] src/game/grid-logic.js — grid 12x12, occupancy, koordinat (modul murni, diuji)
- [x] src/game/grid.js — raycast tap, highlight, place/free (three.js; BELUM diuji di HP)
- [x] src/game/build-state.js — timer konstruksi, pemangkasan, kuis sekali per siklus (diuji logika)
- [x] src/game/building-mesh.js — kerangka & bangunan procedural (placeholder, bukan GLB)
- [x] src/game/buildings.js — spawn mesh, ganti kerangka → bangunan saat selesai (BELUM diuji di HP)
- [x] src/game/economy.js — koin per menit, populasi, batas 480 menit saat offline (diuji logika)
- [x] src/ui/city-hud.js — koin & populasi, panel info bangunan, toast (BELUM diuji di HP)
- [x] src/ui/build-menu.js — daftar bangunan, biaya, status terkunci (BELUM diuji di HP)
- [x] src/game/quiz-logic.js — pilih soal, nilai jawaban, pengali Sekolah, tebakan < 1,5 dtk (diuji logika)
- [x] src/game/quiz.js — kuis isian 3 soal, pangkas timer, log & spaced repetition (BELUM diuji di HP)
- [x] src/game/learning-log.js — log ≤500 entri, wordStats, mastered, metrik D & G (diuji logika)
- [x] src/game/city.js — controller kota: tap → taruh → timer → kuis → koin
- [x] src/ui/city.css — gaya menu, info, kuis, toast (tanpa glassmorphism)
- [x] tests/loop.test.mjs — 15 uji logika loop, lulus di Node 22 (`node --test tests/loop.test.mjs`)
- [ ] src/ui/learning-report.js — TODO (tampilkan metrik A, B, D, G dan daftar kata bermasalah)
- [ ] Metrik A, B, C, E belum dihitung (A & B butuh jadwal review harian; C butuh kalimat contoh kedua; E butuh akurasi per sesi)
- [ ] Topik "daily" (Rumah) dan "verbs" (Sekolah) belum punya file kosakata; kuis keduanya dilewati
- [ ] Kamera kota belum bisa geser & zoom (hanya tap). Prop dekorasi lama masih ada di grid
- [x] Vertical slice: grid + 3 bangunan + timer + 1 kuis — kode selesai; uji logika lulus; sudah dicoba di HP (render dan FPS ok)
- [x] Kosakata Rumah (daily.json) dan Sekolah (verbs.json), 20 kata per topik; modal awal 100 koin; keseimbangan v2 (usulan)
- [ ] Catatan serah-terima dan daftar prioritas: lihat docs/HANDOFF.md (sumber utama untuk melanjutkan)
- [ ] Visual tier + budget §6.2 — TODO (fase 2, setelah vertical slice)
- [ ] Model bangunan GLB + tekstur PBR (§6.1) — TODO (fase 2, butuh aset)
- [ ] Karakter GLB ber-rig + animasi (§6.1) — TODO (fase 2, butuh aset)
- [ ] Modul lama (player, controls, avatar, marker, locations, minigames lain): disimpan, tidak dipakai di jalur utama

### 7.1 Elemen HTML wajib di index.html
~~~html
<div id="app"></div>
<canvas id="scene"></canvas>
<div id="grain"></div>
~~~
Elemen `#vignette` tambahan (overlay CSS, pointer-events none).

### 7.2 Kontrak modul (revisi; modul lama tetap didukung)
- createScene(canvas, app) → { scene, camera, renderer, clock, start }
- createDialog({ app, name, text, words?, button?, onClose }) → { el, close }; words = [{ en, id, example? }]
- loadProgress() → progressObj; saveProgress(progress) → void
- addXp(progress, points) → level baru (level = floor(xp / 100) + 1)
- touchStreak(progress, now?) → streak harian
- addToQueue(progress, word, correct?, now?) → { word, box, dueAt }; getDueWords(progress, now?) → string[]
- Kontrak kota (dibuat di fase ini; revisi dari rancangan awal):
  - createGrid(scene, { size: 12, tile: 2 }) → { logic, pick(ndc, camera), place(tile, mesh), free(tile), showHighlight(tile, ok) }
  - createBuildings(scene, grid, defs, list) → { place(typeId, tile, now), tick(now), list() }
  - createEconomy(progress, defs) → { tick(now), spend(cost), canAfford(cost), coinsPerMinute(), population() }
  - runQuiz(ctx, entry) → Promise<{ correct, total, skipped }>; ctx = { app, progress, defs, onChange? }
  - createCity({ scene, camera, renderer, app, progress }) → { update(now), grid, economy }
  - Modul murni (tanpa three.js/DOM): build-state.js, grid-logic.js, economy.js, quiz-logic.js, learning-log.js
  - progress (§5.7) bertambah: coins, population, buildings[], lastTickAt, log[], wordStats{}. Kunci `unlocked` tidak dipakai untuk bangunan; keterbukaan diturunkan dari `requires` di buildings.json.
  - wordStats per kata menambah field internal `lastCorrectDay` (hari jawaban benar terakhir yang dihitung ke streak).
  - Bangunan di progress.buildings: { id, type, c, r, startedAt, doneAt, done, quizUsed }.
- Modul lama (tidak dipakai di jalur utama, disimpan): createPlayer, createTouchControls, addMarker, LOCATIONS, run(ctx, loc) minigames.

## 8. Next Steps (revisi)
1. Setujui revisi PRD ini (sudah disetujui user).
2. data/buildings.json + game/buildings.js + game/grid.js: tile bisa ditaruh, bangunan spawn dengan timer.
3. game/economy.js + ui/city-hud.js: koin & populasi berjalan.
4. game/quiz.js + ui/build-menu.js: kuis mempercepat timer, menu membuka bangunan.
5. game/learning-log.js: tulis log jawaban dan hitung wordStats (§5.8).
6. Uji loop penuh di HP (build → tunggu → kuis → koin) lalu catat hasilnya di §7.
7. Setelah ada ±50 jawaban uji, cek metrik A dan E terhadap target §5.8.
8. Fase 2 visual: tier visual + budget §6.2, lalu model bangunan GLB dan tekstur PBR.
9. Fase 2 karakter: model ber-rig dan animasi (§6.1), lalu uji di HP dengan kriteria §6.3.

## 9. Konvensi Kode
- ESM (import/export), tanpa default export untuk modul game.
- Tidak ada console.log di commit final.
- Komentar singkat bahasa Indonesia untuk logika non-obvious.
- Nama variabel bahasa Inggris, teks UI bahasa Indonesia/Inggris.

## 10. Aturan Update PRD
- Setiap AI wajib memperbarui §7 (ubah TODO → DONE) setiap selesai mengerjakan file.
- Setiap jawaban AI yang menyelesaikan tugas harus menyertakan blok `UPDATE PRD` (hanya bagian §7) agar user tinggal copy-paste.
- Jika ada perubahan kontrak modul, wajib update §7.2.
