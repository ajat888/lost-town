// Uji fitur tahap lanjut: metrik A, B, E, F; biaya naik; susun kata; campuran topik.
// Hanya modul murni. Jalankan: node --test tests/features.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { retentionA, progressB, sessionsE, activityF, SESSION_GAP_MS } from '../src/game/metrics.js';
import { effectiveCost, COST_GROWTH } from '../src/game/build-state.js';
import { tokenize, joinTokens, scrambleTokens, mixTopic } from '../src/game/quiz-logic.js';

const here = dirname(fileURLToPath(import.meta.url));
const DEFS = JSON.parse(readFileSync(join(here, '../src/data/buildings.json'), 'utf8')).buildings;
const DAY = 86400000;
const T0 = 1700000000000;
const a = (word, t, correct = true, extra = {}) => ({ word, t, correct, guess: false, mode: 'fill', type: 'recall', ...extra });

test('metrik A: review hari 1 dihitung, hari 0 tidak', () => {
  const log = [
    a('egg', T0, false), // hari 0, diabaikan
    a('egg', T0 + DAY, true),
    a('milk', T0, true),
    a('milk', T0 + DAY, false),
    a('milk', T0 + 3 * DAY, true),
  ];
  const r = retentionA(log);
  assert.equal(r.d1, 0.5); // egg 1/1, milk 0/1 -> rata-rata 0,5
  assert.equal(r.d3, 1);
  assert.equal(r.d7, null);
});

test('metrik A mengabaikan tebakan', () => {
  const log = [a('egg', T0), { ...a('egg', T0 + DAY), guess: true }];
  assert.equal(retentionA(log).d1, null);
});

test('metrik B: 3 benar di hari berbeda dalam 14 hari, hanya kata yang sudah 14 hari', () => {
  const now = T0 + 20 * DAY;
  const log = [
    a('bread', T0, true), a('bread', T0 + DAY, true), a('bread', T0 + 2 * DAY, true),
    a('salt', T0, true), a('salt', T0 + DAY, false),
    a('fresh', T0 + 18 * DAY, true), // belum 14 hari sejak pertama
  ];
  const b = progressB(log, now);
  assert.equal(b.eligible, 2);
  assert.equal(b.reached, 1);
  assert.equal(b.share, 0.5);
});

test('metrik B null jika belum ada kata yang sudah 14 hari', () => {
  assert.equal(progressB([a('x', T0)], T0 + DAY).share, null);
});

test('metrik E: sesi dipisah jeda 30 menit, tren tidak turun', () => {
  const log = [];
  // sesi 1: 1 dari 2 benar
  log.push(a('a', T0, true), a('b', T0 + 1000, false));
  // sesi 2 setelah jeda: 2 dari 2 benar
  const s2 = T0 + SESSION_GAP_MS + 60000;
  log.push(a('c', s2, true), a('d', s2 + 1000, true));
  const e = sessionsE(log);
  assert.equal(e.count, 2);
  assert.equal(e.last, 1);
  assert.equal(e.trendOk, true);
});

test('metrik E: tren turun terdeteksi', () => {
  const log = [];
  let t = T0;
  const sessionAcc = [1, 0.5, 0];
  for (const acc of sessionAcc) {
    log.push(a('x', t, acc >= 1), a('y', t + 1000, acc >= 0.5));
    t += SESSION_GAP_MS + 60000;
  }
  const e = sessionsE(log);
  assert.equal(e.trendOk, false);
});

test('metrik F: hari aktif dan kembali di hari 1', () => {
  const f = activityF([a('x', T0), a('y', T0 + DAY)]);
  assert.equal(f.activeDays, 2);
  assert.equal(f.d1, true);
  assert.equal(f.d7, false);
  assert.equal(activityF([]), null);
});

test('biaya naik setiap bangunan jenis sama dibangun', () => {
  const rumah = DEFS.find((d) => d.id === 'rumah');
  assert.equal(effectiveCost(rumah, []), 50);
  const one = [{ type: 'rumah' }];
  assert.equal(effectiveCost(rumah, one), Math.round(50 * COST_GROWTH));
  const other = [{ type: 'pasar' }, { type: 'pasar' }];
  assert.equal(effectiveCost(rumah, other), 50, 'jenis lain tidak menaikkan biaya');
});

test('susun kata: kata tunggal dipecah huruf, frasa dipecah kata', () => {
  assert.deepEqual(tokenize('go'), ['g', 'o']);
  assert.deepEqual(tokenize('thank you'), ['thank', 'you']);
  assert.equal(joinTokens(['thank', 'you'], 'thank you'), 'thank you');
  assert.equal(joinTokens(['g', 'o'], 'go'), 'go');
});

test('susun kata: hasil acak berbeda dari urutan benar bila memungkinkan', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 20; i++) {
    const s = scrambleTokens(tokenize('bread'), rng);
    assert.notEqual(s.join(''), 'bread');
    assert.deepEqual([...s].sort(), ['a', 'b', 'd', 'e', 'r']);
  }
  assert.deepEqual(scrambleTokens(['x']), ['x']);
});

test('campur topik: soal terakhir diganti kata topik lain, bukan duplikat', () => {
  const base = [{ en: 'a' }, { en: 'b' }, { en: 'c' }];
  const others = [{ en: 'z' }];
  const mixed = mixTopic(base, others, () => 0.1);
  assert.equal(mixed.length, 3);
  assert.equal(mixed[2].en, 'z');
  assert.deepEqual(mixTopic(base, [], Math.random), base);
  assert.deepEqual(mixTopic(base, [{ en: 'a' }], () => 0.1), base);
});
