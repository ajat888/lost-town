# Catatan serah-terima: Lost Town

Terakhir diperbarui: 2027-01-01 (sesi tester, setelah rekaman kedua). Branch kerja: `main` (deploy otomatis ke Vercel).
Dokumen ini melengkapi PRD. Aturan PRD tetap berlaku, terutama §7 (status) dan §10 (update PRD setiap selesai satu file).

## Mulai dari sini (untuk sesi baru atau agent lain)
1. Baca dokumen ini, lalu PRD §7 dan §7.2.
2. Jalankan uji logika: `node --test tests/loop.test.mjs tests/balance.test.mjs tests/learning.test.mjs` (harus lulus, 28 uji).
3. Pekerjaan berikutnya ada di bagian "Belum selesai" di bawah. Urutan sudah ditentukan. Jangan tambah fitur baru sebelum playtest penuh dilakukan.

## Status singkat
Game **belum siap dipakai belajar**. Loop inti berjalan di HP: bangun → kuis → koin → laporan. Dua rekaman tester sudah dianalisis. Belum ada bukti bahwa belajar kosakata benar-benar terjadi. Itu butuh pengguna nyata dan data metrik.

## Sudah selesai (kode di `main`)
- Data: `src/data/buildings.json` (Rumah, Pasar, Sekolah). Kosakata: `vocab/market.json`, `vocab/daily.json` (Rumah), `vocab/verbs.json` (Sekolah). Tiap topik 20 kata. Tiap kata punya `example` dan `example2` (kata target muncul tepat sekali di `example2`).
- Grid 12x12: `grid-logic.js` (murni), `grid.js` (three.js).
- Bangunan: `build-state.js` (timer, kuis sekali per siklus), `buildings.js`, `building-mesh.js` (placeholder procedural).
- Ekonomi: `economy.js` (koin per menit, populasi, batas 480 menit saat offline).
- Kuis: `quiz-logic.js` (murni: `questionType`, `blankSentence`, `capCut`), `quiz.js`. Soal ke-2 adalah transfer: kalimat `example2` dengan kata dikosongkan. Tebakan < 1,5 dtk tidak memangkas timer. Pemangkasan maksimal setengah dari waktu bangun.
- Belajar: `learning-log.js` (log ≤500 entri, wordStats, mastered, metrik C, D, dan G, serta `summarize`).
- Laporan: `ui/learning-report.js`, dibuka dari tombol "Laporan" di kanan atas. Metrik A, B, dan E ditulis sebagai belum dihitung.
- UI: `city.js` (controller), `build-menu.js` (bisa digeser, tepi kanan dipudarkan), `city-hud.js`, `city.css`. Toast di atas menu bangun, tidak menutupi info bangunan.
- Info bangunan: hanya menampilkan efek yang dimiliki bangunan itu. Sekolah menulis "Kuis lebih cepat ×1,25", tidak "Produksi: 0".
- Mode kota tanpa dekorasi: rumah dan lapak dekorasi lama tidak dirender (`createScene(..., { decor: false })`). Pohon dan lampu ikut hilang.
- Performa: render hanya saat ada perubahan. Penghitung `?perf=1`. Mode `?lite=1` untuk uji A/B. Hasil rekaman: 43 draw call, sekitar 4.300 triangle, render 0 per detik saat diam.
- Progres: modal awal 100 koin sekali untuk pemain baru atau pemain lama tanpa bangunan (`starterGranted`).

## Angka keseimbangan (v3, setingan tester)
| Bangunan | Biaya | Waktu bangun | Efek | Detik per jawaban benar |
|---|---|---|---|---|
| Rumah | 50 | 30 dtk | 20 koin/menit, populasi 2 | 15 |
| Pasar | 100 | 60 dtk | 10 koin/menit | 20 |
| Sekolah | 150 | 90 dtk | kuis lebih cepat ×1,25 | 25 |

Hasil simulasi (`tests/balance.test.mjs`, pemain selalu membangun begitu mampu, kuis dibatasi setengah waktu bangun):
- Pasar terbuka sekitar menit 2,7.
- Sekolah terbuka sekitar menit 7,8.
- Kuis hanya memangkas sekitar 0,2 menit dibanding tanpa kuis. Dampaknya hampir tidak terasa.

Catatan: setingan ini dipilih supaya tester cepat sampai ke ujung. Untuk pelajar sungguhan, pemasukan sebesar ini membuat kuis tidak berarti. Kalibrasi ulang wajib sebelum rilis ke pelajar.

Kesalahan yang sudah diperbaiki: di v2 dan v3 kuis bisa menghabiskan seluruh waktu bangun Rumah dan Pasar, sehingga keduanya langsung jadi. Sekarang dibatasi setengah.

## Hasil rekaman tester
- **Rekaman 1** (16:32): render on demand sudah bekerja. Diam = 0 render per detik.
- **Rekaman 2** (17:07): alur lengkap berjalan di HP. Soal transfer tampil benar ("Hi Dad, ___ feeling?"). Laporan terbuka, angka terbaca. Masalah yang ditemukan dan sudah diperbaiki di commit ini: kuis menghabiskan waktu bangun; dekorasi terlihat seperti bangunan pemain; info Sekolah menulis "Produksi: 0"; toast menutupi info; menu terpotong di kanan.

## Belum selesai (urut prioritas)
1. **Playtest ulang di HP** setelah perbaikan commit ini: cek kuis tidak lagi langsung menyelesaikan bangunan, mode kota bersih dari dekorasi, toast tidak menutupi info, dan menu bisa digeser.
2. **Dekorasi.** Pohon dan lampu sudah ikut hilang di mode kota. Kalau ingin dikembalikan, pakai gaya yang jelas berbeda dari bangunan pemain, dan jangan rumah atau lapak.
3. **Metrik A dan B** (retensi D1/D7 dan kemajuan 2 minggu). Butuh jadwal review harian dan data berhari-hari.
4. **Metrik E** (akurasi per sesi dan tren 5 sesi).
5. **Kuis susun kata dan interleaving** (PRD §5.4, §5.5). Baru isian dan transfer.
6. **Campuran topik**: kata dari topik lama belum dicampur ke kuis baru.
7. **Kamera kota**: hanya tap, belum geser dan zoom (PRD §5.2).
8. **Tier visual low/high** dan pengurangan draw call (PRD §6.1–6.2). Prioritas rendah.
9. **Fase 2 visual** (GLB, PBR, karakter ber-rig): belum. Butuh aset.
10. **Upgrade bangunan**: belum ada di §5.1.
11. **Minigame `match`** tidak masuk log belajar. Kalau dipakai lagi, perlu dicatat.
12. **Kalibrasi ulang keseimbangan** sebelum rilis ke pelajar.

## Hal yang perlu diputuskan pemilik game
- Apakah kuis tetap isian dan transfer, atau perlu susun kata dan pilihan ganda juga?
- Berapa kata per topik yang dianggap cukup untuk satu semester belajar? Sekarang 20.
- Apakah ada audio pengucapan (`audio` opsional di §5.6)?
- Siapa pengguna uji pertama, dan berapa orang? Target metrik di §5.8 hanya bermakna dengan sampel nyata (±50 jawaban).
- Kapan angka keseimbangan dinaikkan kembali dari setingan tester?

## Cara kerja dan aturan
- Repo: `ajat888/lost-town`, branch `main`.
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
- `d290cef` pajak v3, kalimat transfer, laporan belajar
- commit berikutnya (perbaikan dari rekaman 2): batas pemangkasan kuis, dekorasi disembunyikan, info efek, toast dan menu
