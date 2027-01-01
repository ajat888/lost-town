// Metrik A, B, E, dan F (PRD §5.8). Modul murni, dihitung dari log jawaban.
// Jawaban tebakan (guess) tidak ikut, sesuai §5.8-E.
const DAY = 86400000;
export const SESSION_GAP_MS = 30 * 60000; // jeda lebih dari 30 menit memisahkan dua sesi
const live = (log) => log.filter((e) => !e.guess);

// Metrik A: akurasi review pada hari 1, 3, dan 7 setelah kata pertama kali dijawab.
// Dirata-rata per kata. Hari 0 tidak dihitung (itu belajar, bukan review).
export function retentionA(log) {
  const answers = live(log);
  const first = new Map();
  for (const e of answers) {
    if (!first.has(e.word) || e.t < first.get(e.word)) first.set(e.word, e.t);
  }
  const out = {};
  for (const d of [1, 3, 7]) {
    const byWord = new Map();
    for (const e of answers) {
      const off = (e.t - first.get(e.word)) / DAY;
      if (off < d - 0.5 || off >= d + 0.5) continue;
      const slot = byWord.get(e.word) || { ok: 0, n: 0 };
      slot.n += 1;
      if (e.correct) slot.ok += 1;
      byWord.set(e.word, slot);
    }
    const accs = [...byWord.values()].map((s) => s.ok / s.n);
    out[`d${d}`] = accs.length ? accs.reduce((a, b) => a + b, 0) / accs.length : null;
    out[`n${d}`] = accs.length;
  }
  return out;
}

// Metrik B: bagian kata yang mencapai 3 benar berturut-turut di hari berbeda dalam 14 hari pertama.
// Hanya kata yang sudah 14 hari sejak pertama dijawab, agar adil. Null jika belum ada kata seperti itu.
export function progressB(log, now = Date.now()) {
  const byWord = new Map();
  for (const e of live(log)) {
    const arr = byWord.get(e.word) || [];
    arr.push(e);
    byWord.set(e.word, arr);
  }
  let eligible = 0;
  let reached = 0;
  for (const arr of byWord.values()) {
    arr.sort((a, b) => a.t - b.t);
    const start = arr[0].t;
    if (now - start < 14 * DAY) continue;
    eligible += 1;
    let streak = 0;
    let lastDay = null;
    let ok = false;
    for (const e of arr) {
      if (e.t - start > 14 * DAY) break;
      if (!e.correct) {
        streak = 0;
        lastDay = null;
        continue;
      }
      const day = Math.floor(e.t / DAY);
      if (lastDay !== day) {
        streak += 1;
        lastDay = day;
      }
      if (streak >= 3) {
        ok = true;
        break;
      }
    }
    if (ok) reached += 1;
  }
  return { eligible, reached, share: eligible ? reached / eligible : null };
}

// Metrik E: akurasi per sesi dan tren 5 sesi terakhir. Tren "tidak turun" berarti sesi terakhir
// tidak lebih rendah dari sesi pertama di jendela 5 sesi itu.
export function sessionsE(log) {
  const sorted = live(log).slice().sort((a, b) => a.t - b.t);
  const sessions = [];
  let cur = null;
  let prev = 0;
  for (const e of sorted) {
    if (!cur || e.t - prev > SESSION_GAP_MS) {
      cur = { n: 0, ok: 0 };
      sessions.push(cur);
    }
    cur.n += 1;
    if (e.correct) cur.ok += 1;
    prev = e.t;
  }
  const acc = sessions.map((s) => s.ok / s.n);
  const last5 = acc.slice(-5);
  return {
    count: acc.length,
    last: acc.length ? acc[acc.length - 1] : null,
    last5,
    trendOk: last5.length >= 2 ? last5[last5.length - 1] >= last5[0] : null,
  };
}

// Metrik F (proxy): hari aktif dan apakah pemain kembali di hari ke-1 dan ke-7 setelah hari pertama.
// Per pemain (true/false). Angka agregat dihitung dari banyak pemain di luar modul ini.
export function activityF(log) {
  const days = new Set(live(log).map((e) => Math.floor(e.t / DAY)));
  if (!days.size) return null;
  const first = Math.min(...days);
  return {
    activeDays: days.size,
    d1: days.has(first + 1),
    d7: days.has(first + 7),
  };
}
