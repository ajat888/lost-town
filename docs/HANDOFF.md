# Catatan serah-terima: Lost Town

Terakhir diperbarui: 2027-01-01. Branch kerja: `main` (deploy otomatis ke Vercel).
Dokumen ini melengkapi PRD. Aturan PRD tetap berlaku, terutama §7 (status) dan §10 (update PRD setiap selesai satu file).

## Status singkat
Game **belum siap dipakai belajar**. Loop inti (bangun → tunggu → kuis → koin) sudah berjalan di kode dan lolos uji logika. Yang belum terbukti: belajar kosakata benar-benar terjadi. Itu butuh pengguna nyata dan data metrik, dan belum ada.

## Sudah selesai (kode di `main`)
- Data: `src/data/buildings.json` (Rumah, Pasar, Sekolah), `vocab/market.json` (20 kata), `vocab/daily.json` (20 kata, Rumah), `vocab/verbs.json` (20 kata, Sekolah).
- Grid 12x12: `grid-logic.js` (murni), `grid.js` (three.js).
- Bangunan: `build-state.js` (timer, kuis sekali per siklus), `buildings.js`, `building-mesh.js` (placeholder procedural).
- Ekonomi: `economy.js` (koin per menit, populasi, batas 480 menit saat offline).
- Kuis: `quiz-logic.js` (murni), `quiz.js` (isian 3 soal, tebakan < 1,5 dtk tidak memangkas timer).
- Belajar: `learning-log.js` (log ≤500 entri, wordStats, mastered, metrik D dan G).
- UI: `city.js` (controller), `build-menu.js`, `city-hud.js`, `city.css`.
- Performa: render hanya saat ada perubahan. Penghitung `?perf=1`. Mode `?lite=1` untuk uji A/B.
- Progres: modal awal 100 koin sekali untuk pemain baru atau pemain lama tanpa bangunan (`starterGranted`).

## Angka keseimbangan (v2, usulan)
| Bangunan | Biaya | Waktu bangun | Efek | Detik per jawaban benar |
|---|---|---|---|---|
| Rumah | 50 | 30 dtk | 6 koin/menit, populasi 2 | 15 |
| Pasar | 100 | 60 dtk | 10 koin/menit | 20 |
| Sekolah | 150 | 90 dtk | kuis lebih cepat ×1,25 | 25 |

Hasil simulasi (`tests/balance.test.mjs`, pemain selalu membangun begitu mampu):
- Pasar terbuka sekitar menit 8.
- Sekolah terbuka sekitar menit 18.
- Kuis hanya memangkas sekitar 1 menit. Dampaknya masih kecil. Ini perlu diuji di HP sebelum diubah lagi.

Semua angka ini belum diuji dengan pemain sungguhan.

## Belum selesai (urut prioritas)
1. **Playtest penuh di HP.** Belum ada konfirmasi bahwa alur bangun → kuis → koin terasa benar di layar. Catat bug yang muncul.
2. **`src/ui/learning-report.js`** (PRD §7). Tampilkan metrik D, G, dan daftar kata bermasalah. Ini syarat agar hasil belajar bisa dilihat.
3. **Metrik A dan B** (retensi dan kemajuan). Butuh jadwal review harian dan data berhari-hari. Belum dihitung.
4. **Metrik C** (transfer). Butuh kalimat contoh kedua untuk setiap kata. Belum ada field `example2`. Tambahkan ke skema §5.6 sebelum dipakai.
5. **Metrik E** (akurasi per sesi). Belum dihitung.
6. **Kuis susun kata dan interleaving** (PRD §5.4, §5.5). Baru isian.
7. **Pasar, Sekolah, Rumah dalam satu sesi**: kata dari topik lama belum dicampur ke kuis baru (interleaving).
8. **Kamera kota**: hanya tap, belum geser dan zoom (PRD §5.2). Dekorasi lama masih ada di area grid.
9. **Tier visual low/high** dan pengurangan draw call (PRD §6.1–6.2). Belum. Performa saat ini sudah lumayan, jadi ini prioritas rendah.
10. **Fase 2 visual** (GLB, PBR, karakter ber-rig): belum. Butuh aset.
11. **Upgrade bangunan**: belum ada di §5.1.
12. **Minigame `match`** tidak masuk log belajar. Kalau dipakai lagi, perlu dicatat.

## Hal yang perlu diputuskan pemilik game
- Apakah kuis hanya isian (sekarang), atau juga susun kata dan pilihan ganda?
- Berapa kata per topik yang dianggap cukup untuk satu semester belajar? Sekarang 20.
- Apakah ada audio pengucapan (`audio` opsional di §5.6)?
- Siapa pengguna uji pertama, dan berapa orang? Target metrik di §5.8 hanya bermakna dengan sampel nyata.

## Cara melanjutkan di sesi baru
- Repo: `ajat888/lost-town`, branch `main`.
- Uji logika: `node --test tests/loop.test.mjs` dan `node --test tests/balance.test.mjs` (keduanya harus lulus, 19 uji).
- Cek sintaks: `node --check <file>`. Jangan jalankan `npm install` atau `npm run build` di sandbox. Build dilakukan GitHub Actions dan Vercel.
- Uji di HP: `/?perf=1` untuk angka performa. `/?perf=1&lite=1` untuk uji A/B.
- Aturan kode: maks 500 baris per file, tanpa `console.log`, tanpa emoji sebagai ikon, tanpa glassmorphism atau backdrop-blur.
- Setiap selesai satu file: perbarui PRD §7 dan catatan ini. Jika kontrak modul berubah, perbarui PRD §7.2.
- Modul lama (`player.js`, `controls.js`, `avatar.js`, `locations.js`, minigame `sentence`, `listen`, `speak`, `fill`, `rumah`, `sumur`, `gereja`, `pasar`) disimpan, tidak dipakai di jalur utama.

## Riwayat commit penting
- `b869490` vertical slice kota (masuk `main` lewat PR #1)
- `74e2aa3` render on demand, penghitung performa
- `9dfb77c` mode `?lite=1`
- `b0faacd` kosakata Rumah dan Sekolah, modal awal, simulasi keseimbangan
- commit berikutnya: keseimbangan v2 dan catatan ini
