# Catatan serah-terima: Lost Town

Terakhir diperbarui: 2027-01-01. Branch kerja: `main` (deploy otomatis ke Vercel).
Dokumen ini melengkapi PRD. Aturan PRD tetap berlaku, terutama §7 (status) dan §10 (update PRD setiap selesai satu file).

## Status singkat
Game **belum siap dipakai belajar**. Loop inti (bangun → tunggu → kuis → koin) sudah berjalan di kode dan lolos uji logika. Kuis sekarang punya dua jenis soal: ingat, dan transfer dalam kalimat baru. Laporan belajar sudah bisa dibuka. Yang belum terbukti: belajar kosakata benar-benar terjadi. Itu butuh pengguna nyata dan data metrik, dan belum ada.

## Sudah selesai (kode di `main`)
- Data: `src/data/buildings.json` (Rumah, Pasar, Sekolah). Kosakata: `vocab/market.json`, `vocab/daily.json` (Rumah), `vocab/verbs.json` (Sekolah). Tiap topik 20 kata, dan tiap kata punya `example` dan `example2`.
- Grid 12x12: `grid-logic.js` (murni), `grid.js` (three.js).
- Bangunan: `build-state.js` (timer, kuis sekali per siklus), `buildings.js`, `building-mesh.js` (placeholder procedural).
- Ekonomi: `economy.js` (koin per menit, populasi, batas 480 menit saat offline).
- Kuis: `quiz-logic.js` (murni, termasuk `questionType` dan `blankSentence`), `quiz.js`. Soal ke-2 adalah transfer: kalimat `example2` dengan kata dikosongkan. Tebakan < 1,5 dtk tidak memangkas timer.
- Belajar: `learning-log.js` (log ≤500 entri, wordStats, mastered, metrik C, D, dan G, serta `summarize`).
- Laporan: `ui/learning-report.js`, dibuka dari tombol "Laporan" di kanan atas. Menampilkan jawaban, akurasi, active recall, selisih transfer, dan kata perlu latihan.
- UI: `city.js` (controller), `build-menu.js`, `city-hud.js`, `city.css`.
- Performa: render hanya saat ada perubahan. Penghitung `?perf=1`. Mode `?lite=1` untuk uji A/B. Hasil uji: 43 draw call, sekitar 4.300 triangle.
- Progres: modal awal 100 koin sekali untuk pemain baru atau pemain lama tanpa bangunan (`starterGranted`).

## Angka keseimbangan (v3, setingan tester)
| Bangunan | Biaya | Waktu bangun | Efek | Detik per jawaban benar |
|---|---|---|---|---|
| Rumah | 50 | 30 dtk | 20 koin/menit, populasi 2 | 15 |
| Pasar | 100 | 60 dtk | 10 koin/menit | 20 |
| Sekolah | 150 | 90 dtk | kuis lebih cepat ×1,25 | 25 |

Hasil simulasi (`tests/balance.test.mjs`, pemain selalu membangun begitu mampu):
- Pasar terbuka sekitar menit 2,5.
- Sekolah terbuka sekitar menit 7,5.

Catatan penting: angka ini dipilih supaya tester cepat sampai ke ujung. Untuk pelajar sungguhan, pemasukan sebesar ini membuat kuis hampir tidak punya arti, karena kuis hanya memangkas sekitar 1 menit. Sebelum rilis ke pelajar, angka ini harus dinaikkan kembali dan diuji ulang.

Semua angka ini belum diuji dengan pemain sungguhan.

## Belum selesai (urut prioritas)
1. **Playtest penuh di HP.** Belum ada konfirmasi bahwa alur bangun → kuis (termasuk soal transfer) → koin → laporan terasa benar di layar. Catat bug yang muncul.
2. **Metrik A dan B** (retensi D1/D7 dan kemajuan 2 minggu). Butuh jadwal review harian dan data berhari-hari. Belum dihitung.
3. **Metrik E** (akurasi per sesi dan tren 5 sesi). Belum dihitung.
4. **Kuis susun kata dan interleaving** (PRD §5.4, §5.5). Baru isian dan transfer.
5. **Pasar, Sekolah, Rumah dalam satu sesi**: kata dari topik lama belum dicampur ke kuis baru.
6. **Kamera kota**: hanya tap, belum geser dan zoom (PRD §5.2). Dekorasi lama masih ada di area grid.
7. **Tier visual low/high** dan pengurangan draw call (PRD §6.1–6.2). Prioritas rendah, karena performa sudah lumayan.
8. **Fase 2 visual** (GLB, PBR, karakter ber-rig): belum. Butuh aset.
9. **Upgrade bangunan**: belum ada di §5.1.
10. **Minigame `match`** tidak masuk log belajar. Kalau dipakai lagi, perlu dicatat.
11. **Kalibrasi ulang keseimbangan** sebelum rilis ke pelajar (lihat catatan di atas).

## Hal yang perlu diputuskan pemilik game
- Apakah kuis tetap isian dan transfer, atau perlu susun kata dan pilihan ganda juga?
- Berapa kata per topik yang dianggap cukup untuk satu semester belajar? Sekarang 20.
- Apakah ada audio pengucapan (`audio` opsional di §5.6)?
- Siapa pengguna uji pertama, dan berapa orang? Target metrik di §5.8 hanya bermakna dengan sampel nyata (±50 jawaban).
- Kapan angka keseimbangan dinaikkan kembali dari setingan tester?

## Cara melanjutkan di sesi baru
- Repo: `ajat888/lost-town`, branch `main`.
- Uji logika: `node --test tests/loop.test.mjs tests/balance.test.mjs tests/learning.test.mjs` (harus lulus, 27 uji).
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
- `b3d00f6` keseimbangan v2 dan catatan serah-terima
- commit berikutnya: pajak v3, kalimat transfer, laporan belajar
