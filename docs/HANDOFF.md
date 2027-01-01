# Catatan serah-terima: Lost Town

Terakhir diperbarui: 2027-01-01 (setelah rekaman ketiga). Branch kerja: `main` (deploy otomatis ke Vercel).
Dokumen ini melengkapi PRD. Aturan PRD tetap berlaku, terutama §7 (status) dan §10 (update PRD setiap selesai satu file).

## Mulai dari sini (untuk sesi baru atau agent lain)
1. Baca dokumen ini, lalu PRD §7 dan §7.2.
2. Jalankan semua uji logika: `node --test tests/loop.test.mjs tests/balance.test.mjs tests/learning.test.mjs tests/features.test.mjs` (harus lulus, 39 uji).
3. Bagian "Belum selesai" di bawah adalah daftar sebenarnya. Beberapa item butuh keputusan pemilik atau pengguna nyata. Jangan menandainya selesai tanpa itu.

## Status singkat
Game **belum siap dipakai belajar**. Loop inti berjalan di HP: bangun → kuis → koin → laporan. Ketiga rekaman tester sudah dianalisis. Metrik A, B, E, dan F sudah dihitung dari kode, tetapi angkanya belum bermakna tanpa ±50 jawaban dari beberapa pengguna. Belum ada bukti bahwa belajar kosakata benar-benar terjadi.

## Sudah selesai (kode di `main`)
- Data: `buildings.json` (Rumah, Pasar, Sekolah). Kosakata: `market.json`, `daily.json` (Rumah), `verbs.json` (Sekolah). Tiap topik 20 kata, tiap kata punya `example` dan `example2`.
- Grid 12x12: `grid-logic.js` (murni), `grid.js` (three.js).
- Bangunan: `build-state.js` (timer, kuis sekali per siklus, `effectiveCost`), `buildings.js`, `building-mesh.js` (placeholder procedural).
- Ekonomi: `economy.js` (koin per menit, populasi, batas 480 menit saat offline).
- Kuis (`quiz.js`, `quiz-logic.js`): tiga soal. Soal 1 ingat (isian). Soal 2 transfer (kalimat `example2` dengan kata dikosongkan). Soal 3 susun kata (huruf atau kata diacak, tap untuk menyusun). Kata dicampur dengan topik lain yang sudah terbuka. Tebakan isian < 1,5 dtk tidak memangkas timer. Pemangkasan maksimal setengah waktu bangun.
- Belajar: `learning-log.js` (log ≤500 entri, wordStats, mastered, metrik C, D, G, `summarize`), `metrics.js` (metrik A, B, E, F).
- Laporan: `ui/learning-report.js`, tombol "Laporan" kanan atas. Menampilkan A (hari 1, 3, 7), B, C, D, E, F, dan G. Setiap metrik menyebut targetnya dan jumlah sampel.
- UI: `city.js`, `build-menu.js` (bisa digeser, tepi kanan dipudarkan, biaya sudah naik), `city-hud.js`, `city.css`.
- Biaya naik: setiap bangunan jenis sama yang dibangun, biayanya naik 15% (`COST_GROWTH`). Rumah: 50, 58, 66, 76, ... Ini menjawab inflasi dari rekaman 3 (13 Rumah menghasilkan 260 koin/menit).
- Info bangunan: hanya menampilkan efek yang dimiliki bangunan itu.
- Mode kota tanpa dekorasi lama (`createScene(..., { decor: false })`). Pohon dan lampu ikut hilang.
- Performa: render hanya saat ada perubahan. Penghitung `?perf=1`. Mode `?lite=1` untuk uji A/B.
- Progres: modal awal 100 koin sekali untuk pemain baru atau pemain lama tanpa bangunan (`starterGranted`).

## Koreksi dari analisis sebelumnya
Rumah-rumah merah yang saya sebut dekorasi di rekaman 2 sebenarnya **Rumah yang dibangun tester sendiri**. Populasi 26 di rekaman 3 menunjukkan 13 Rumah. Dekorasi memang sudah disembunyikan, tetapi masalah sebenarnya adalah ekonomi yang tidak punya batas.

## Angka keseimbangan (v3, setingan tester)
| Bangunan | Biaya dasar | Waktu bangun | Efek | Detik per jawaban benar |
|---|---|---|---|---|
| Rumah | 50 | 30 dtk | 20 koin/menit, populasi 2 | 15 |
| Pasar | 100 | 60 dtk | 10 koin/menit | 20 |
| Sekolah | 150 | 90 dtk | kuis lebih cepat ×1,25 | 25 |

Simulasi (`tests/balance.test.mjs`, satu bangunan tiap jenis): Pasar sekitar menit 2,7, Sekolah sekitar menit 7,8. Kuis hanya memangkas sekitar 0,2 menit. Angka ini untuk tester, bukan pelajar. Kalibrasi ulang wajib sebelum rilis.

## Hasil rekaman tester
- **Rekaman 1**: render on demand bekerja. Diam = 0 render per detik.
- **Rekaman 2**: alur lengkap di HP. Soal transfer tampil benar. Laporan terbuka.
- **Rekaman 3**: tester membangun 13 Rumah dan 1 Pasar dalam beberapa menit. Koin mencapai 1.755. Menu bisa digeser. Info Pasar "Sudah selesai dibangun" tampil benar. Masalah utama: ekonomi tanpa batas. Sudah diperbaiki dengan kenaikan biaya.

## Belum selesai
Bagian ini jujur: item di bawah belum selesai dan tidak bisa diselesaikan tanpa keputusan atau data dari orang lain.

Bisa dikerjakan di sesi berikutnya, tanpa keputusan tambahan:
1. **Kamera kota**: geser dan zoom dengan batas (PRD §5.2). Belum ada.
2. **Tier visual low/high** (PRD §6.1–6.2): deteksi `navigator.deviceMemory`, pixel ratio dan peta bayangan diturunkan di tier low. Belum ada.
3. **Upgrade bangunan** (PRD §5.1): belum ada.
4. **Dekorasi yang tidak menyerupai bangunan**, kalau ingin dikembalikan (pohon, lampu).
5. **Minigame `match`** tidak dipakai di jalur kota, jadi tidak perlu log. Sudah dicatat.

Butuh keputusan pemilik:
6. **Kalibrasi keseimbangan** sebelum rilis ke pelajar. Angka v3 hanya untuk tester.
7. **Jumlah kata per topik**. Sekarang 20.
8. **Audio pengucapan** (`audio` opsional di §5.6). Perlu keputusan dan aset.

Butuh pengguna nyata:
9. **Playtest ulang di HP** setelah commit ini: cek kuis susun kata, campuran topik, biaya yang naik, dan laporan A, B, E, F.
10. **Validasi metrik A, B, E, F** dengan ±50 jawaban dari beberapa pengguna. Sebelum itu angkanya belum bermakna.
11. **Metrik F agregat**: saat ini per pemain. Angka gabungan harus dihitung dari banyak pemain di luar game.

Butuh aset atau pekerjaan besar, belum dimulai:
12. **Fase 2 visual** (PRD §6.1): model GLB, tekstur PBR, karakter ber-rig, dan animasi. Butuh aset yang belum ada. Tanpa itu, PRD §6.3 tidak bisa diuji.

## Cara kerja dan aturan
- Repo: `ajat888/lost-town`, branch `main`.
- Cek sintaks: `node --check <file>`. Jangan jalankan `npm install` atau `npm run build` di sandbox. Build dilakukan GitHub Actions dan Vercel.
- Uji di HP: `/?perf=1` untuk angka performa. `/?perf=1&lite=1` untuk uji A/B.
- Aturan kode: maks 500 baris per file, tanpa `console.log`, tanpa emoji sebagai ikon, tanpa glassmorphism atau backdrop-blur.
- Setiap selesai satu file: perbarui PRD §7 dan catatan ini. Jika kontrak modul berubah, perbarui PRD §7.2.
- Modul lama (`player.js`, `controls.js`, `avatar.js`, `locations.js`, minigame `sentence`, `listen`, `speak`, `fill`, `rumah`, `sumur`, `gereja`, `pasar`, `match`) disimpan, tidak dipakai di jalur utama.

## Riwayat commit penting
- `b869490` vertical slice kota (masuk `main` lewat PR #1)
- `74e2aa3` render on demand, penghitung performa
- `9dfb77c` mode `?lite=1`
- `b0faacd` kosakata Rumah dan Sekolah, modal awal, simulasi keseimbangan
- `b3d00f6` keseimbangan v2 dan catatan serah-terima
- `d290cef` pajak v3, kalimat transfer, laporan belajar
- `42a0dff` perbaikan dari rekaman 2 (batas kuis, dekorasi, info, toast, menu)
- commit berikutnya: metrik A, B, E, F; susun kata; campuran topik; biaya naik
